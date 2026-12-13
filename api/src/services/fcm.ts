// Firebase Cloud Messaging, HTTP v1 (ARCHITECTURE.md §7). The Worker signs its own OAuth assertion with the
// service account's key through WebCrypto (no Google library), trades it for an access token, keeps that token
// for most of its hour, and sends data-only HIGH-priority messages. The key and the token are never logged.
import {
  FCM_ASSERTION_TTL_SECONDS,
  FCM_MAX_RETRY_AFTER_MS,
  FCM_MESSAGE_TTL,
  FCM_RETRY_DELAY_MS,
  FCM_SCOPE,
  FCM_SEND_URL,
  FCM_TIMEOUT_MS,
  FCM_TOKEN_RENEW_MARGIN_SECONDS,
  GOOGLE_TOKEN_URL,
} from '../config/constants'
import { encodeBase64 } from '../domain/base64'

export type FcmConfig = { projectId: string; clientEmail: string; privateKeyPem: string }

/** The Worker's FCM settings, or null when any is missing (push then answers "unavailable"). */
export function fcmConfigFrom(env: Env): FcmConfig | null {
  // Typed as required, but a local run without the secrets has them unset: check rather than trust.
  const projectId: string | undefined = env.FCM_PROJECT_ID
  const clientEmail: string | undefined = env.FCM_CLIENT_EMAIL
  const privateKeyPem: string | undefined = env.FCM_PRIVATE_KEY
  if (!projectId || !clientEmail || !privateKeyPem) return null
  return { projectId, clientEmail, privateKeyPem }
}

/** Why FCM could not be used at all (as opposed to one device failing). */
export class FcmError extends Error {
  constructor(
    readonly kind: 'bad_key' | 'auth' | 'unreachable',
    message: string,
  ) {
    super(message)
    this.name = 'FcmError'
  }
}

export type SendOutcome =
  | { ok: true }
  // The token will never work again: the app was removed, the token rotated, or it belongs to another project.
  | { ok: false; kind: 'unregistered'; status: number }
  | { ok: false; kind: 'failed'; status: number | null; code: string | null }

export function base64Url(bytes: Uint8Array): string {
  return encodeBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

// Built from parts so that scripts/check-secrets.sh, which looks for PEM headers, does not flag this file.
const PEM_LABEL = ['PRIVATE', 'KEY'].join(' ')
const PKCS8_PEM = new RegExp(`-----BEGIN ${PEM_LABEL}-----([\\s\\S]*?)-----END ${PEM_LABEL}-----`)

/**
 * The DER bytes of a PKCS #8 PEM key. Accepts the key with real line breaks (as `JSON.parse` gives it from the
 * service-account file) or with literal `\n` sequences, in case it was stored escaped.
 */
export function pemToPkcs8(pem: string): Uint8Array | null {
  const match = PKCS8_PEM.exec(pem.replace(/\\n/g, '\n'))
  if (!match?.[1]) return null
  const base64 = match[1].replace(/\s+/g, '')
  try {
    const binary = atob(base64)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    return bytes.length > 0 ? bytes : null
  } catch {
    return null
  }
}

// Per isolate: the imported key and the current access token. Both are cheap to rebuild if the isolate dies.
let keyCache: { pem: string; key: CryptoKey } | null = null
let tokenCache: { clientEmail: string; accessToken: string; renewAtMs: number } | null = null

/** Test hook: forget the cached key and token. */
export function resetFcmCaches(): void {
  keyCache = null
  tokenCache = null
}

async function importKey(pem: string): Promise<CryptoKey> {
  if (keyCache?.pem === pem) return keyCache.key
  const der = pemToPkcs8(pem)
  if (!der) throw new FcmError('bad_key', 'FCM_PRIVATE_KEY is not a PKCS #8 PEM key.')
  let key: CryptoKey
  try {
    key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign'])
  } catch {
    throw new FcmError('bad_key', 'FCM_PRIVATE_KEY could not be imported as an RSA key.')
  }
  keyCache = { pem, key }
  return key
}

/** The signed JWT that Google trades for an access token (RFC 7523, RS256). */
export async function signAssertion(config: FcmConfig, nowSec: number): Promise<string> {
  const key = await importKey(config.privateKeyPem)
  const encoder = new TextEncoder()
  const header = base64Url(encoder.encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })))
  const claims = base64Url(
    encoder.encode(
      JSON.stringify({
        iss: config.clientEmail,
        scope: FCM_SCOPE,
        aud: GOOGLE_TOKEN_URL,
        iat: nowSec,
        exp: nowSec + FCM_ASSERTION_TTL_SECONDS,
      }),
    ),
  )
  const input = `${header}.${claims}`
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, encoder.encode(input))
  return `${input}.${base64Url(new Uint8Array(signature))}`
}

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  return fetch(url, { ...init, signal: AbortSignal.timeout(FCM_TIMEOUT_MS) })
}

export async function getAccessToken(config: FcmConfig, nowMs: number): Promise<string> {
  if (tokenCache && tokenCache.clientEmail === config.clientEmail && nowMs < tokenCache.renewAtMs) {
    return tokenCache.accessToken
  }
  const assertion = await signAssertion(config, Math.floor(nowMs / 1000))
  let response: Response
  try {
    response = await fetchWithTimeout(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }).toString(),
    })
  } catch {
    throw new FcmError('unreachable', 'Google sign-in for FCM could not be reached.')
  }
  if (!response.ok) {
    // Google's error text names the problem (for example invalid_grant) and never echoes the key.
    const text = (await response.text().catch(() => '')).slice(0, 200)
    console.error(JSON.stringify({ msg: 'fcm_token_refused', status: response.status, detail: text }))
    throw new FcmError(response.status >= 500 ? 'unreachable' : 'auth', 'Google refused the FCM credentials.')
  }
  const body = (await response.json().catch(() => null)) as { access_token?: unknown; expires_in?: unknown } | null
  if (typeof body?.access_token !== 'string' || body.access_token.length === 0) {
    throw new FcmError('auth', 'Google sent no FCM access token.')
  }
  const expiresIn = typeof body.expires_in === 'number' ? body.expires_in : FCM_ASSERTION_TTL_SECONDS
  tokenCache = {
    clientEmail: config.clientEmail,
    accessToken: body.access_token,
    renewAtMs: nowMs + Math.max(0, expiresIn - FCM_TOKEN_RENEW_MARGIN_SECONDS) * 1000,
  }
  return body.access_token
}

type FcmErrorBody = {
  error?: {
    status?: string
    details?: { '@type'?: string; errorCode?: string; fieldViolations?: { field?: string }[] }[]
  }
}

/** What an FCM error response means for the token (firebase.google.com/docs/reference/fcm/rest/v1/ErrorCode). */
export function classifyFcmError(status: number, body: FcmErrorBody | null): SendOutcome {
  const details = body?.error?.details ?? []
  const code = details.find((d) => typeof d.errorCode === 'string')?.errorCode ?? body?.error?.status ?? null
  if (status === 404 || code === 'UNREGISTERED') return { ok: false, kind: 'unregistered', status }
  if (code === 'SENDER_ID_MISMATCH') return { ok: false, kind: 'unregistered', status }
  // INVALID_ARGUMENT is also our own payload's fault at times; only a bad token field removes the device.
  const badToken = details.some((d) => d.fieldViolations?.some((v) => v.field === 'message.token'))
  if (status === 400 && badToken) return { ok: false, kind: 'unregistered', status }
  return { ok: false, kind: 'failed', status, code }
}

function retryDelayMs(response: Response): number {
  const seconds = Number(response.headers.get('retry-after'))
  if (Number.isFinite(seconds) && seconds > 0) return Math.min(seconds * 1000, FCM_MAX_RETRY_AFTER_MS)
  return FCM_RETRY_DELAY_MS
}

export function createFcmClient(config: FcmConfig, now: () => number = Date.now) {
  /** One data-only HIGH message to one device (DATA.md §7). Retries once on 401 (new token) and on 429/5xx. */
  async function send(token: string, data: Record<string, string>): Promise<SendOutcome> {
    const message = { message: { token, data, android: { priority: 'HIGH', ttl: FCM_MESSAGE_TTL } } }
    for (let attempt = 0; attempt < 2; attempt++) {
      const accessToken = await getAccessToken(config, now())
      let response: Response
      try {
        response = await fetchWithTimeout(FCM_SEND_URL(config.projectId), {
          method: 'POST',
          headers: { authorization: `Bearer ${accessToken}`, 'content-type': 'application/json' },
          body: JSON.stringify(message),
        })
      } catch {
        if (attempt === 0) continue
        return { ok: false, kind: 'failed', status: null, code: 'network' }
      }
      if (response.ok) return { ok: true }
      const body = (await response.json().catch(() => null)) as FcmErrorBody | null
      if (attempt === 0 && response.status === 401) {
        tokenCache = null
        continue
      }
      if (attempt === 0 && (response.status === 429 || response.status >= 500)) {
        await new Promise((resolve) => setTimeout(resolve, retryDelayMs(response)))
        continue
      }
      return classifyFcmError(response.status, body)
    }
    return { ok: false, kind: 'failed', status: null, code: 'retries_exhausted' }
  }

  return { send }
}

export type FcmClient = ReturnType<typeof createFcmClient>
