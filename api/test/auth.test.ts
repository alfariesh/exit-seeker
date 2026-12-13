import { env, exports } from 'cloudflare:workers'
import { sign } from 'hono/jwt'
import { describe, expect, it } from 'vitest'

import { SESSION_AUDIENCE, SIWS_NONCE_TTL_SECONDS } from '../src/config/constants'
import { errorEnvelopeSchema, meSchema, sessionResponseSchema, siwsNonceResponseSchema } from '../src/contract'
import { encodeBase64 } from '../src/domain/base64'
import { buildSiwsPayload, createSiwsMessageText } from '../src/domain/siws'
import { createTestWallet, post, requestPayload, signedBody } from './siws-helpers'

async function errorCode(response: Response): Promise<string> {
  return errorEnvelopeSchema.parse(await response.json()).error.code
}

const getMe = (token?: string) =>
  exports.default.fetch('https://api.test/v1/me', {
    headers: token === undefined ? {} : { authorization: `Bearer ${token}` },
  })

describe('POST /v1/auth/siws/nonce', () => {
  it('builds the whole payload for our origin and stores a 10-minute nonce', async () => {
    const response = await post('/v1/auth/siws/nonce', {})
    expect(response.status).toBe(200)
    const { payload } = siwsNonceResponseSchema.parse(await response.json())

    expect(payload.domain).toBe(new URL(env.APP_ORIGIN).host)
    expect(payload.uri).toBe(env.APP_ORIGIN)
    expect(payload.chainId).toBe('solana:mainnet')
    expect(payload.version).toBe('1')
    expect(payload.nonce).toMatch(/^[0-9a-f]{32}$/)
    const lifetime = Date.parse(payload.expirationTime) - Date.parse(payload.issuedAt)
    expect(lifetime).toBe(SIWS_NONCE_TTL_SECONDS * 1000)

    const row = await env.DB.prepare('SELECT expires_at, used_at FROM nonces WHERE nonce = ?1')
      .bind(payload.nonce)
      .first<{ expires_at: number; used_at: number | null }>()
    expect(row?.used_at).toBeNull()
    expect(row?.expires_at).toBe(Date.parse(payload.expirationTime) / 1000)
  })

  it('never hands out the same nonce twice', async () => {
    const nonces = await Promise.all(Array.from({ length: 5 }, async () => (await requestPayload()).nonce))
    expect(new Set(nonces).size).toBe(5)
  })
})

describe('POST /v1/auth/siws/verify', () => {
  it('signs in a valid wallet signature and returns a working session', async () => {
    const wallet = await createTestWallet()
    const response = await post('/v1/auth/siws/verify', await signedBody(wallet, await requestPayload()))
    expect(response.status).toBe(200)
    const session = sessionResponseSchema.parse(await response.json())

    expect(session.wallet).toEqual({
      address: wallet.address,
      skrName: null,
      isSeeker: false,
      slotLimit: 3,
      slotsUsed: 0,
    })
    const days = (Date.parse(session.expiresAt) - Date.now()) / 86_400_000
    expect(days).toBeGreaterThan(29.9)
    expect(days).toBeLessThanOrEqual(30)

    const me = await getMe(session.token)
    expect(me.status).toBe(200)
    expect(meSchema.parse(await me.json()).address).toBe(wallet.address)
  })

  it('signs in again later with a fresh nonce (same wallet row)', async () => {
    const wallet = await createTestWallet()
    for (let i = 0; i < 2; i++) {
      const response = await post('/v1/auth/siws/verify', await signedBody(wallet, await requestPayload()))
      expect(response.status).toBe(200)
    }
    const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM wallets WHERE address = ?1')
      .bind(wallet.address)
      .first<{ n: number }>()
    expect(row?.n).toBe(1)
  })

  it('rejects a replayed nonce', async () => {
    const wallet = await createTestWallet()
    const body = await signedBody(wallet, await requestPayload())
    expect((await post('/v1/auth/siws/verify', body)).status).toBe(200)

    const replay = await post('/v1/auth/siws/verify', body)
    expect(replay.status).toBe(401)
    expect(await errorCode(replay)).toBe('nonce_used')
  })

  it('lets only one of two simultaneous uses of a nonce through', async () => {
    const wallet = await createTestWallet()
    const body = await signedBody(wallet, await requestPayload())
    const results = await Promise.all([post('/v1/auth/siws/verify', body), post('/v1/auth/siws/verify', body)])
    expect(results.map((r) => r.status).sort()).toEqual([200, 401])
  })

  it('rejects an expired nonce', async () => {
    const wallet = await createTestWallet()
    const nonce = 'expired0000000000000000000000001'
    const expiresAt = Math.floor(Date.now() / 1000) - 5
    await env.DB.prepare('INSERT INTO nonces (nonce, expires_at) VALUES (?1, ?2)').bind(nonce, expiresAt).run()
    const payload = buildSiwsPayload(env.APP_ORIGIN, nonce, expiresAt)

    const response = await post('/v1/auth/siws/verify', await signedBody(wallet, payload))
    expect(response.status).toBe(401)
    expect(await errorCode(response)).toBe('nonce_expired')
  })

  it('rejects a nonce the server never issued', async () => {
    const wallet = await createTestWallet()
    const payload = buildSiwsPayload(env.APP_ORIGIN, 'f'.repeat(32), Math.floor(Date.now() / 1000) + 600)
    const response = await post('/v1/auth/siws/verify', await signedBody(wallet, payload))
    expect(response.status).toBe(401)
    expect(await errorCode(response)).toBe('nonce_unknown')
  })

  it('rejects a tampered signature, and the nonce stays usable', async () => {
    const wallet = await createTestWallet()
    const payload = await requestPayload()
    const body = await signedBody(wallet, payload)
    const signature = Uint8Array.from(atob(body.signature), (ch) => ch.charCodeAt(0))
    signature[10] = (signature[10] as number) ^ 0x01

    const response = await post('/v1/auth/siws/verify', { ...body, signature: encodeBase64(signature) })
    expect(response.status).toBe(401)
    expect(await errorCode(response)).toBe('signature_invalid')
    // A forged request must not burn the real user's nonce.
    expect((await post('/v1/auth/siws/verify', body)).status).toBe(200)
  })

  it('rejects a tampered message (signature no longer covers it)', async () => {
    const wallet = await createTestWallet()
    const payload = await requestPayload()
    const body = await signedBody(wallet, payload)
    const tampered = createSiwsMessageText({ ...payload, statement: 'Sign in to Exit.' }, wallet.address)

    const response = await post('/v1/auth/siws/verify', {
      ...body,
      signedMessage: encodeBase64(new TextEncoder().encode(tampered)),
    })
    expect(response.status).toBe(401)
    expect(await errorCode(response)).toBe('message_invalid')
  })

  it('rejects a message signed by another key than the address claims', async () => {
    const owner = await createTestWallet()
    const attacker = await createTestWallet()
    const payload = await requestPayload()
    const text = createSiwsMessageText(payload, owner.address)
    const body = await signedBody(attacker, payload, text)

    const response = await post('/v1/auth/siws/verify', { ...body, address: owner.address })
    expect(response.status).toBe(401)
    expect(await errorCode(response)).toBe('signature_invalid')
  })

  it('rejects a message whose address differs from the claimed address', async () => {
    const wallet = await createTestWallet()
    const other = await createTestWallet()
    const body = await signedBody(wallet, await requestPayload())
    const response = await post('/v1/auth/siws/verify', { ...body, address: other.address })
    expect(response.status).toBe(401)
    expect(await errorCode(response)).toBe('message_invalid')
  })

  it.each([
    ['domain', { domain: 'evil.example' }],
    ['uri', { uri: 'https://evil.example' }],
    ['chain', { chainId: 'solana:devnet' }],
    ['expiry', { expirationTime: '2099-01-01T00:00:00.000Z' }],
  ])('rejects a validly signed message with a changed %s', async (_label, change) => {
    const wallet = await createTestWallet()
    const payload = await requestPayload()
    const text = createSiwsMessageText({ ...payload, ...change }, wallet.address)
    const response = await post('/v1/auth/siws/verify', await signedBody(wallet, payload, text))
    expect(response.status).toBe(401)
    expect(await errorCode(response)).toBe('message_invalid')
  })

  it('rejects a body nonce that differs from the signed nonce', async () => {
    const wallet = await createTestWallet()
    const body = await signedBody(wallet, await requestPayload())
    const response = await post('/v1/auth/siws/verify', { ...body, nonce: (await requestPayload()).nonce })
    expect(response.status).toBe(401)
    expect(await errorCode(response)).toBe('message_invalid')
  })

  it.each([
    ['not JSON', 'nope'],
    ['missing fields', { address: 'x' }],
    [
      'bad base64',
      {
        address: '87rRdssFiTJKY4MGARa4G5vQ31hmR7MxSmhzeaJ5AAxJ',
        signedMessage: '***',
        signature: 'AA==',
        nonce: 'abcdefgh',
      },
    ],
    [
      'short signature',
      {
        address: '87rRdssFiTJKY4MGARa4G5vQ31hmR7MxSmhzeaJ5AAxJ',
        signedMessage: 'AA==',
        signature: 'AAAA',
        nonce: 'abcdefgh',
      },
    ],
  ])('answers 400 for %s', async (_label, body) => {
    const response = await post('/v1/auth/siws/verify', body)
    expect(response.status).toBe(400)
    expect(await errorCode(response)).toBe('invalid_request')
  })
})

describe('GET /v1/me', () => {
  // The placeholder bound in vitest.config.ts, never a real secret.
  const sessionSecret = env.SESSION_SECRET

  it('requires a session', async () => {
    const response = await getMe()
    expect(response.status).toBe(401)
    expect(await errorCode(response)).toBe('unauthorized')
  })

  it('rejects garbage and tokens signed with another secret', async () => {
    const now = Math.floor(Date.now() / 1000)
    const forged = await sign(
      {
        sub: '87rRdssFiTJKY4MGARa4G5vQ31hmR7MxSmhzeaJ5AAxJ',
        iat: now,
        exp: now + 60,
        iss: env.APP_ORIGIN,
        aud: SESSION_AUDIENCE,
      },
      'another-secret-another-secret-another-secret',
      'HS256',
    )
    for (const token of ['garbage', forged]) {
      const response = await getMe(token)
      expect(response.status).toBe(401)
      expect(await errorCode(response)).toBe('unauthorized')
    }
  })

  it('says when a session has expired', async () => {
    const now = Math.floor(Date.now() / 1000)
    const expired = await sign(
      {
        sub: '87rRdssFiTJKY4MGARa4G5vQ31hmR7MxSmhzeaJ5AAxJ',
        iat: now - 100,
        exp: now - 10,
        iss: env.APP_ORIGIN,
        aud: SESSION_AUDIENCE,
      },
      sessionSecret,
      'HS256',
    )
    const response = await getMe(expired)
    expect(response.status).toBe(401)
    expect(await errorCode(response)).toBe('session_expired')
  })

  it('rejects a valid token for a wallet that never signed in', async () => {
    const wallet = await createTestWallet()
    const now = Math.floor(Date.now() / 1000)
    const token = await sign(
      { sub: wallet.address, iat: now, exp: now + 60, iss: env.APP_ORIGIN, aud: SESSION_AUDIENCE },
      sessionSecret,
      'HS256',
    )
    expect((await getMe(token)).status).toBe(401)
  })

  it('counts the wallet’s alarm slots', async () => {
    const wallet = await createTestWallet()
    const session = sessionResponseSchema.parse(
      await (await post('/v1/auth/siws/verify', await signedBody(wallet, await requestPayload()))).json(),
    )
    await env.DB.prepare(
      "INSERT INTO alarm_rules (id, wallet_address, mint, symbol, type, threshold_pct, window_min, level, created_at) VALUES ('r1', ?1, 'm', 'S', 'price_drop', 20, 15, 'push', 0)",
    )
      .bind(wallet.address)
      .run()
    const me = meSchema.parse(await (await getMe(session.token)).json())
    expect(me.slotsUsed).toBe(1)
  })
})

describe('GET /favicon.ico', () => {
  it('serves a PNG for the wallet identity', async () => {
    const response = await exports.default.fetch('https://api.test/favicon.ico')
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('image/png')
    const bytes = new Uint8Array(await response.arrayBuffer())
    expect(Array.from(bytes.slice(0, 4))).toEqual([0x89, 0x50, 0x4e, 0x47])
  })
})
