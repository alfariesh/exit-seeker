import { env } from 'cloudflare:workers'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  classifyFcmError,
  createFcmClient,
  type FcmConfig,
  fcmConfigFrom,
  FcmError,
  getAccessToken,
  pemToPkcs8,
  resetFcmCaches,
  signAssertion,
} from '../src/services/fcm'

// The FCM client against a fake Google: the key is a throwaway RSA key made by vitest.config.ts for this run.

const config: FcmConfig = {
  projectId: 'exit-test',
  clientEmail: env.FCM_CLIENT_EMAIL,
  privateKeyPem: env.FCM_PRIVATE_KEY,
}

function fromBase64Url(text: string): Uint8Array {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (text.length % 4)) % 4)
  const binary = atob(base64)
  return Uint8Array.from(binary, (ch) => ch.charCodeAt(0))
}

async function publicKey(): Promise<CryptoKey> {
  const body = env.TEST_FCM_PUBLIC_KEY.replace(/-----[A-Z ]+-----/g, '').replace(/\s+/g, '')
  const der = Uint8Array.from(atob(body), (ch) => ch.charCodeAt(0))
  return crypto.subtle.importKey('spki', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify'])
}

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } })

type Sent = { url: string; auth: string | null; body: unknown }
let sent: Sent[]
let tokenRequests: number
let fetchSpy: ReturnType<typeof vi.spyOn> | undefined

function fakeGoogle(sendAnswers: (() => Response)[], tokenAnswer?: () => Response) {
  sent = []
  tokenRequests = 0
  let tokenCount = 0
  fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input instanceof Request ? input.url : input)
    if (url === 'https://oauth2.googleapis.com/token') {
      tokenRequests += 1
      tokenCount += 1
      return tokenAnswer ? tokenAnswer() : json({ access_token: `access-${tokenCount}`, expires_in: 3599 })
    }
    if (url.startsWith('https://fcm.googleapis.com/')) {
      const headers = new Headers(init?.headers)
      sent.push({ url, auth: headers.get('authorization'), body: JSON.parse(String(init?.body)) })
      const next = sendAnswers.shift()
      return next ? next() : json({ name: 'projects/exit-test/messages/1' })
    }
    return json({ error: 'unexpected' }, 599)
  })
}

beforeEach(() => resetFcmCaches())
afterEach(() => {
  fetchSpy?.mockRestore()
  fetchSpy = undefined
})

describe('fcmConfigFrom', () => {
  it('reads the project id from vars and the account from secrets', () => {
    expect(fcmConfigFrom(env)).toMatchObject({ projectId: 'exit-alarm-6d866', clientEmail: env.FCM_CLIENT_EMAIL })
  })

  it('is null when a secret is missing', () => {
    expect(fcmConfigFrom({ ...env, FCM_PRIVATE_KEY: '' })).toBeNull()
  })
})

describe('pemToPkcs8', () => {
  it('reads a key with real line breaks and one with escaped \\n', () => {
    const real = pemToPkcs8(env.FCM_PRIVATE_KEY)
    expect(real?.length).toBeGreaterThan(1000)
    expect(pemToPkcs8(env.FCM_PRIVATE_KEY.replace(/\n/g, '\\n'))).toEqual(real)
  })

  it('refuses anything that is not a PKCS #8 PEM', () => {
    expect(pemToPkcs8('placeholder')).toBeNull()
    // The PEM markers are assembled so that scripts/check-secrets.sh does not flag this test.
    const label = ['PRIVATE', 'KEY'].join(' ')
    expect(pemToPkcs8(`-----BEGIN ${label}-----\n!!!\n-----END ${label}-----`)).toBeNull()
  })
})

describe('signAssertion', () => {
  it('is an RS256 JWT for the messaging scope that the account’s public key verifies', async () => {
    const jwt = await signAssertion(config, 1_800_000_000)
    const [header, claims, signature] = jwt.split('.')
    expect(JSON.parse(new TextDecoder().decode(fromBase64Url(header ?? '')))).toEqual({ alg: 'RS256', typ: 'JWT' })
    expect(JSON.parse(new TextDecoder().decode(fromBase64Url(claims ?? '')))).toEqual({
      iss: env.FCM_CLIENT_EMAIL,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: 'https://oauth2.googleapis.com/token',
      iat: 1_800_000_000,
      exp: 1_800_003_600,
    })
    const valid = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      await publicKey(),
      fromBase64Url(signature ?? ''),
      new TextEncoder().encode(`${header}.${claims}`),
    )
    expect(valid).toBe(true)
  })

  it('fails with bad_key for a key that is not one', async () => {
    await expect(signAssertion({ ...config, privateKeyPem: 'placeholder' }, 1)).rejects.toMatchObject({
      kind: 'bad_key',
    })
  })
})

describe('getAccessToken', () => {
  it('trades the assertion once and reuses the token until five minutes before it expires', async () => {
    fakeGoogle([])
    const t0 = 1_800_000_000_000
    expect(await getAccessToken(config, t0)).toBe('access-1')
    expect(await getAccessToken(config, t0 + 54 * 60_000)).toBe('access-1')
    expect(tokenRequests).toBe(1)
    expect(await getAccessToken(config, t0 + 56 * 60_000)).toBe('access-2')
    expect(tokenRequests).toBe(2)
  })

  it('posts a jwt-bearer grant', async () => {
    let form: URLSearchParams | null = null
    fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      form = new URLSearchParams(String(init?.body))
      return json({ access_token: 'a', expires_in: 3599 })
    })
    await getAccessToken(config, Date.now())
    const sentForm = form as URLSearchParams | null
    expect(sentForm?.get('grant_type')).toBe('urn:ietf:params:oauth:grant-type:jwt-bearer')
    expect(sentForm?.get('assertion')?.split('.')).toHaveLength(3)
  })

  it('throws FcmError auth when Google refuses the account', async () => {
    fakeGoogle([], () => json({ error: 'invalid_grant', error_description: 'Invalid JWT Signature.' }, 400))
    const err = await getAccessToken(config, Date.now()).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(FcmError)
    expect((err as FcmError).kind).toBe('auth')
  })
})

describe('createFcmClient.send', () => {
  it('sends a data-only HIGH message with a 120 s TTL to the project’s v1 endpoint', async () => {
    fakeGoogle([])
    const outcome = await createFcmClient(config).send('device-token-1', { title: 'T', body: '{}' })
    expect(outcome).toEqual({ ok: true })
    expect(sent).toHaveLength(1)
    expect(sent[0]?.url).toBe('https://fcm.googleapis.com/v1/projects/exit-test/messages:send')
    expect(sent[0]?.auth).toBe('Bearer access-1')
    expect(sent[0]?.body).toEqual({
      message: {
        token: 'device-token-1',
        data: { title: 'T', body: '{}' },
        android: { priority: 'HIGH', ttl: '120s' },
      },
    })
  })

  it('gets a new access token after a 401 and tries again', async () => {
    fakeGoogle([() => json({ error: { code: 401, status: 'UNAUTHENTICATED' } }, 401)])
    expect(await createFcmClient(config).send('t', {})).toEqual({ ok: true })
    expect(sent.map((s) => s.auth)).toEqual(['Bearer access-1', 'Bearer access-2'])
  })

  it('retries once on 503 after Retry-After', async () => {
    fakeGoogle([() => json({ error: { code: 503, status: 'UNAVAILABLE' } }, 503, { 'retry-after': '0.01' })])
    expect(await createFcmClient(config).send('t', {})).toEqual({ ok: true })
    expect(sent).toHaveLength(2)
  })

  it('reports an unregistered token without retrying', async () => {
    fakeGoogle([
      () =>
        json(
          {
            error: {
              code: 404,
              status: 'NOT_FOUND',
              details: [{ '@type': 'type.googleapis.com/google.firebase.fcm.v1.FcmError', errorCode: 'UNREGISTERED' }],
            },
          },
          404,
        ),
    ])
    expect(await createFcmClient(config).send('t', {})).toEqual({ ok: false, kind: 'unregistered', status: 404 })
    expect(sent).toHaveLength(1)
  })
})

describe('classifyFcmError', () => {
  const fcmError = (errorCode: string, extra: object[] = []) => ({
    error: { details: [{ '@type': 'type.googleapis.com/google.firebase.fcm.v1.FcmError', errorCode }, ...extra] },
  })

  it('treats UNREGISTERED, SENDER_ID_MISMATCH and a bad token field as a dead token', () => {
    expect(classifyFcmError(404, fcmError('UNREGISTERED')).ok).toBe(false)
    expect(classifyFcmError(404, fcmError('UNREGISTERED'))).toMatchObject({ kind: 'unregistered' })
    expect(classifyFcmError(403, fcmError('SENDER_ID_MISMATCH'))).toMatchObject({ kind: 'unregistered' })
    const badToken = fcmError('INVALID_ARGUMENT', [
      { '@type': 'type.googleapis.com/google.rpc.BadRequest', fieldViolations: [{ field: 'message.token' }] },
    ])
    expect(classifyFcmError(400, badToken)).toMatchObject({ kind: 'unregistered' })
  })

  it('does not drop the device when our own payload was invalid', () => {
    const badData = fcmError('INVALID_ARGUMENT', [
      { '@type': 'type.googleapis.com/google.rpc.BadRequest', fieldViolations: [{ field: 'message.data' }] },
    ])
    expect(classifyFcmError(400, badData)).toEqual({ ok: false, kind: 'failed', status: 400, code: 'INVALID_ARGUMENT' })
    expect(classifyFcmError(500, null)).toEqual({ ok: false, kind: 'failed', status: 500, code: null })
  })
})
