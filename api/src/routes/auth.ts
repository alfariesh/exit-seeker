import { Hono } from 'hono'

import { AUTH_REQUESTS_PER_MINUTE, SIWS_NONCE_TTL_SECONDS } from '../config/constants'
import { type SessionResponse, type SiwsNonceResponse, siwsVerifyRequestSchema } from '../contract'
import { insertNonce, consumeNonce, readNonce } from '../db/nonces'
import { readProfile, upsertWalletAndReadProfile } from '../db/wallets'
import { decodeBase64 } from '../domain/base64'
import { buildSiwsPayload, checkSiwsMessage, parseSiwsMessage } from '../domain/siws'
import { decodeBase58, isSolanaAddress } from '../domain/solana-address'
import { verifyEd25519 } from '../lib/ed25519'
import { AppError } from '../lib/errors'
import { FixedWindowLimiter } from '../lib/rate-limit'
import { issueSession } from '../lib/session'
import { refreshSeekerProfile } from '../services/seeker-profile'

export const authRoutes = new Hono<{ Bindings: Env }>()

const authLimiter = new FixedWindowLimiter(AUTH_REQUESTS_PER_MINUTE, 60_000)

authRoutes.use('*', async (c, next) => {
  const retryAfter = authLimiter.hit(c.req.header('cf-connecting-ip') ?? 'unknown', Date.now())
  if (retryAfter > 0) {
    c.header('Retry-After', String(retryAfter))
    throw new AppError(429, 'rate_limited', 'Too many requests. Try again in a minute.')
  }
  await next()
})

// POST /v1/auth/siws/nonce — the whole sign-in payload is built here, so the app cannot choose its fields.
authRoutes.post('/siws/nonce', async (c) => {
  const nonce = randomNonce()
  const expiresAtSec = nowSeconds() + SIWS_NONCE_TTL_SECONDS
  await insertNonce(c.env.DB, nonce, expiresAtSec)
  const body: SiwsNonceResponse = { payload: buildSiwsPayload(c.env.APP_ORIGIN, nonce, expiresAtSec) }
  return c.json(body)
})

// POST /v1/auth/siws/verify — checks, in order: request shape → the signed text names our nonce → the nonce is
// known, unused and unexpired → every field is what we issued → the Ed25519 signature → consume the nonce
// atomically → the Seeker checks (best effort, D-047). Consuming last means a forged request cannot burn a real
// user's nonce; the atomic UPDATE still makes the nonce single-use (D-030).
authRoutes.post('/siws/verify', async (c) => {
  const parsed = siwsVerifyRequestSchema.safeParse(await c.req.json().catch(() => null))
  if (!parsed.success) throw badRequest()
  const { address, nonce } = parsed.data

  const publicKey = isSolanaAddress(address) ? decodeBase58(address) : null
  const signedMessage = decodeBase64(parsed.data.signedMessage)
  const signature = decodeBase64(parsed.data.signature)
  if (!publicKey || !signedMessage || !signature || signature.length !== 64) throw badRequest()

  let text: string
  try {
    text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: false }).decode(signedMessage)
  } catch {
    throw invalidMessage()
  }
  const message = parseSiwsMessage(text)
  if (!message || message.nonce !== nonce) throw invalidMessage()

  const now = nowSeconds()
  const row = await readNonce(c.env.DB, nonce)
  if (!row) throw new AppError(401, 'nonce_unknown', 'This sign-in request is not ours. Start again.')
  if (row.usedAt !== null) throw nonceUsed()
  if (row.expiresAt <= now) throw new AppError(401, 'nonce_expired', 'This sign-in request expired. Start again.')

  const check = checkSiwsMessage(message, buildSiwsPayload(c.env.APP_ORIGIN, nonce, row.expiresAt), address)
  if (check !== 'ok') throw invalidMessage()

  if (!(await verifyEd25519(publicKey, signedMessage, signature))) {
    throw new AppError(401, 'signature_invalid', 'The wallet signature did not match. Start again.')
  }
  if (!(await consumeNonce(c.env.DB, nonce, now))) throw nonceUsed()

  const created = await upsertWalletAndReadProfile(c.env.DB, address, now)
  // The Seeker checks use the address the signature was just verified against (ARCHITECTURE.md §9).
  await refreshSeekerProfile(c.env, address)
  const wallet = (await readProfile(c.env.DB, address)) ?? created
  const session = await issueSession(c.env, address, now)
  const body: SessionResponse = { ...session, wallet }
  return c.json(body)
})

function randomNonce(): string {
  // 128 random bits as hex: alphanumeric, as SIWS requires of a nonce.
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

function nowSeconds(): number {
  return Math.floor(Date.now() / 1000)
}

function badRequest() {
  return new AppError(400, 'invalid_request', 'The sign-in request is malformed.')
}

function invalidMessage() {
  return new AppError(401, 'message_invalid', 'The signed message is not the one we asked for. Start again.')
}

function nonceUsed() {
  return new AppError(401, 'nonce_used', 'This sign-in request was already used. Start again.')
}
