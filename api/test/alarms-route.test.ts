import { env, exports } from 'cloudflare:workers'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  alarmRuleSchema,
  alarmRulesResponseSchema,
  alarmTestResponseSchema,
  deviceResponseSchema,
  errorEnvelopeSchema,
  meSchema,
  pushBodySchema,
} from '../src/contract'
import { upsertWalletAndReadProfile } from '../src/db/wallets'
import { MAX_ARMED_TOKENS } from '../src/domain/alarm-rules'
import { encodeBase58 } from '../src/domain/solana-address'
import { issueSession } from '../src/lib/session'
import { resetFcmCaches } from '../src/services/fcm'
import { freshIp } from './siws-helpers'

// Route tests for /v1/alarms and /v1/devices with CoinGecko, Google sign-in and FCM replaced by a fake `fetch`.
// Each test uses fresh wallets and mints: the in-isolate caches and limiters outlive a single test.

const newAddress = () => encodeBase58(crypto.getRandomValues(new Uint8Array(32)))
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

type Holding = { mint: string; symbol: string; balance: string }
type Fake = { holdings?: Holding[]; e1Status?: number; fcm?: (token: string) => Response }

let fetchSpy: ReturnType<typeof vi.spyOn> | undefined
let fcmSent: { token: string; data: Record<string, string> }[] = []
let coinGeckoCalls = 0

function fakeUpstreams(fake: Fake = {}) {
  fcmSent = []
  coinGeckoCalls = 0
  fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = new URL(String(input instanceof Request ? input.url : input))
    if (url.hostname === 'pro-api.coingecko.com') {
      coinGeckoCalls += 1
      if (url.pathname.endsWith('/balances')) {
        if (fake.e1Status) return json({ error: 'down' }, fake.e1Status)
        const balances = (fake.holdings ?? []).map((h) => ({
          network: 'solana',
          address: h.mint,
          token_type: 'spl',
          name: h.symbol,
          symbol: h.symbol,
          decimals: 6,
          coingecko_coin_id: null,
          balance_raw: '1000000',
          balance: h.balance,
          price_usd: '2',
          value_usd: '2',
          h24_price_change_percentage: '0',
          total_reserve_in_usd: '500000',
        }))
        const wallet = url.pathname.split('/').at(-2) ?? ''
        return json({
          data: {
            id: wallet,
            type: 'wallet_balance',
            attributes: { wallet_address: wallet, total_value_usd: '2', total_holdings: 1, networks: [], balances },
          },
        })
      }
      if (url.pathname.includes('/tokens/multi/')) {
        const mints = (url.pathname.split('/').at(-1) ?? '').split(',')
        return json({
          data: mints.map((m) => ({
            id: `solana_${m}`,
            type: 'token',
            attributes: { address: m, symbol: `T${m.slice(0, 3)}`, name: 'Token', image_url: null, price_usd: '1' },
          })),
        })
      }
    }
    if (url.hostname === 'oauth2.googleapis.com') return json({ access_token: 'access', expires_in: 3599 })
    if (url.hostname === 'fcm.googleapis.com') {
      const body = JSON.parse(String(init?.body)) as { message: { token: string; data: Record<string, string> } }
      fcmSent.push({ token: body.message.token, data: body.message.data })
      return fake.fcm ? fake.fcm(body.message.token) : json({ name: 'projects/x/messages/1' })
    }
    return json({ error: 'unexpected' }, 599)
  })
}

beforeEach(() => resetFcmCaches())
afterEach(() => {
  fetchSpy?.mockRestore()
  fetchSpy = undefined
})

async function signedInWallet(): Promise<string> {
  const wallet = newAddress()
  await upsertWalletAndReadProfile(env.DB, wallet, Math.floor(Date.now() / 1000))
  return wallet
}

async function call(method: string, path: string, wallet: string | null, body?: unknown) {
  const headers: Record<string, string> = { 'content-type': 'application/json', 'cf-connecting-ip': freshIp() }
  if (wallet) {
    const { token } = await issueSession(env, wallet, Math.floor(Date.now() / 1000))
    headers.authorization = `Bearer ${token}`
  }
  return exports.default.fetch(`https://api.test${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

async function errorCode(response: Response) {
  return errorEnvelopeSchema.parse(await response.json()).error.code
}

const rule = (mint: string, extra: object = {}) => ({
  mint,
  type: 'liquidity_drop',
  thresholdPct: 25,
  windowMin: 15,
  level: 'alarm',
  ...extra,
})

describe('alarm rules', () => {
  it('needs a session', async () => {
    expect((await call('GET', '/v1/alarms', null)).status).toBe(401)
    expect((await call('POST', '/v1/alarms', null, rule(newAddress()))).status).toBe(401)
    expect((await call('POST', '/v1/devices', null, { fcmToken: 'x'.repeat(40) })).status).toBe(401)
    expect((await call('POST', '/v1/alarms/test', null)).status).toBe(401)
  })

  it('creates a rule with the held symbol and position snapshot, then lists it', async () => {
    const wallet = await signedInWallet()
    const mint = newAddress()
    fakeUpstreams({ holdings: [{ mint, symbol: 'WIF', balance: '1234.5' }] })

    const created = await call('POST', '/v1/alarms', wallet, rule(mint))
    expect(created.status).toBe(201)
    const armed = alarmRuleSchema.parse(await created.json())
    expect(armed).toMatchObject({ mint, symbol: 'WIF', type: 'liquidity_drop', thresholdPct: 25, windowMin: 15 })
    expect(armed).toMatchObject({ level: 'alarm', enabled: true, snoozedUntil: null })

    const stored = await env.DB.prepare('SELECT balance, wallet_address FROM alarm_rules WHERE id = ?1')
      .bind(armed.id)
      .first<{ balance: string; wallet_address: string }>()
    expect(stored).toEqual({ balance: '1234.5', wallet_address: wallet })

    const list = alarmRulesResponseSchema.parse(await (await call('GET', '/v1/alarms', wallet)).json())
    expect(list).toEqual({ rules: [armed], slotLimit: 3, slotsUsed: 1 })
  })

  it('arms a token the wallet does not hold with a zero snapshot and the symbol from CoinGecko', async () => {
    const wallet = await signedInWallet()
    const mint = newAddress()
    fakeUpstreams({ holdings: [] })
    const armed = alarmRuleSchema.parse(await (await call('POST', '/v1/alarms', wallet, rule(mint))).json())
    expect(armed.symbol).toBe(`T${mint.slice(0, 3)}`)
    const stored = await env.DB.prepare('SELECT balance FROM alarm_rules WHERE id = ?1').bind(armed.id).first()
    expect(stored).toEqual({ balance: '0' })
  })

  it('still stores the rule, without a snapshot, when the portfolio cannot be read', async () => {
    const wallet = await signedInWallet()
    fakeUpstreams({ e1Status: 400 })
    const response = await call('POST', '/v1/alarms', wallet, rule(newAddress()))
    expect(response.status).toBe(201)
    const armed = alarmRuleSchema.parse(await response.json())
    const stored = await env.DB.prepare('SELECT balance FROM alarm_rules WHERE id = ?1').bind(armed.id).first()
    expect(stored).toEqual({ balance: null })
  })

  it('validates the body before any CoinGecko call', async () => {
    const wallet = await signedInWallet()
    fakeUpstreams()
    const cases: [object, string][] = [
      [rule('not-a-mint-at-all-but-long-enough-0000000'), 'invalid_mint'],
      [rule(newAddress(), { thresholdPct: 0 }), 'invalid_threshold'],
      [rule(newAddress(), { thresholdPct: 100 }), 'invalid_threshold'],
      [rule(newAddress(), { windowMin: 10 }), 'invalid_request'],
      [rule(newAddress(), { type: 'moon' }), 'invalid_request'],
      [rule(newAddress(), { level: 'loud' }), 'invalid_request'],
    ]
    for (const [body, code] of cases) {
      const response = await call('POST', '/v1/alarms', wallet, body)
      expect(response.status).toBe(400)
      expect(await errorCode(response)).toBe(code)
    }
    expect(coinGeckoCalls).toBe(0)
  })

  it('refuses an alarm on SOL or a stablecoin, which no watched pool could ever trigger', async () => {
    const wallet = await signedInWallet()
    fakeUpstreams()
    const payoutMints = [
      '11111111111111111111111111111111',
      'So11111111111111111111111111111111111111112',
      'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
      'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
    ]
    for (const mint of payoutMints) {
      const response = await call('POST', '/v1/alarms', wallet, rule(mint))
      expect(response.status).toBe(400)
      expect(await errorCode(response)).toBe('not_alarmable')
    }
    expect(coinGeckoCalls).toBe(0)
  })

  it('refuses the same rule type twice for one token', async () => {
    const wallet = await signedInWallet()
    const mint = newAddress()
    fakeUpstreams()
    expect((await call('POST', '/v1/alarms', wallet, rule(mint))).status).toBe(201)
    const again = await call('POST', '/v1/alarms', wallet, rule(mint, { thresholdPct: 40 }))
    expect(again.status).toBe(409)
    expect(await errorCode(again)).toBe('rule_exists')
  })

  it('counts slots by token: three tokens fill it, another rule type on one of them does not', async () => {
    const wallet = await signedInWallet()
    const [a, b, c, d] = [newAddress(), newAddress(), newAddress(), newAddress()]
    fakeUpstreams()
    for (const mint of [a, b, c]) expect((await call('POST', '/v1/alarms', wallet, rule(mint))).status).toBe(201)
    const priceRule = rule(b, { type: 'price_drop', thresholdPct: 30, level: 'push' })
    expect((await call('POST', '/v1/alarms', wallet, priceRule)).status).toBe(201)

    const fourth = await call('POST', '/v1/alarms', wallet, rule(d))
    expect(fourth.status).toBe(409)
    const envelope = errorEnvelopeSchema.parse(await fourth.json())
    expect(envelope.error.code).toBe('slot_limit_reached')
    expect(envelope.error.message).toContain('3 tokens')

    const list = alarmRulesResponseSchema.parse(await (await call('GET', '/v1/alarms', wallet)).json())
    expect(list.rules).toHaveLength(4)
    expect(list.slotsUsed).toBe(3)
    const me = meSchema.parse(await (await call('GET', '/v1/me', wallet)).json())
    expect(me.slotsUsed).toBe(3)
  })

  it('frees the slot when a token’s last rule is deleted', async () => {
    const wallet = await signedInWallet()
    const [a, b, c, d] = [newAddress(), newAddress(), newAddress(), newAddress()]
    fakeUpstreams()
    const ids: string[] = []
    for (const mint of [a, b, c]) {
      ids.push(alarmRuleSchema.parse(await (await call('POST', '/v1/alarms', wallet, rule(mint))).json()).id)
    }
    expect((await call('DELETE', `/v1/alarms/${ids[0]}`, wallet)).status).toBe(204)
    expect((await call('POST', '/v1/alarms', wallet, rule(d))).status).toBe(201)
    expect((await call('DELETE', `/v1/alarms/${ids[0]}`, wallet)).status).toBe(404)
  })

  it('edits threshold, window, level and on/off, and keeps the token and type', async () => {
    const wallet = await signedInWallet()
    const mint = newAddress()
    fakeUpstreams({ holdings: [{ mint, symbol: 'BONK', balance: '10' }] })
    const armed = alarmRuleSchema.parse(await (await call('POST', '/v1/alarms', wallet, rule(mint))).json())

    fakeUpstreams({ holdings: [{ mint, symbol: 'BONK', balance: '7.5' }] })
    const response = await call('PUT', `/v1/alarms/${armed.id}`, wallet, {
      thresholdPct: 40,
      windowMin: 60,
      level: 'push',
      enabled: false,
    })
    expect(response.status).toBe(200)
    expect(alarmRuleSchema.parse(await response.json())).toEqual({
      ...armed,
      thresholdPct: 40,
      windowMin: 60,
      level: 'push',
      enabled: false,
    })
    const stored = await env.DB.prepare('SELECT balance FROM alarm_rules WHERE id = ?1').bind(armed.id).first()
    // The snapshot follows the wallet's current balance (refreshed on edit). The E1 cache is per wallet and 60 s,
    // so the first read's value may answer; either way it is the wallet's own balance.
    expect(['10', '7.5']).toContain((stored as { balance: string }).balance)

    const bad = await call('PUT', `/v1/alarms/${armed.id}`, wallet, { thresholdPct: 120 })
    expect(await errorCode(bad)).toBe('invalid_threshold')
    const empty = await call('PUT', `/v1/alarms/${armed.id}`, wallet, {})
    expect(await errorCode(empty)).toBe('invalid_request')
  })

  it('never shows or changes another wallet’s rule', async () => {
    const owner = await signedInWallet()
    const other = await signedInWallet()
    fakeUpstreams()
    const armed = alarmRuleSchema.parse(await (await call('POST', '/v1/alarms', owner, rule(newAddress()))).json())
    expect((await call('PUT', `/v1/alarms/${armed.id}`, other, { thresholdPct: 50 })).status).toBe(404)
    expect((await call('DELETE', `/v1/alarms/${armed.id}`, other)).status).toBe(404)
    const list = alarmRulesResponseSchema.parse(await (await call('GET', '/v1/alarms', other)).json())
    expect(list.rules).toEqual([])
  })

  it('answers 401 for a session whose wallet row is gone', async () => {
    fakeUpstreams()
    const ghost = newAddress()
    expect((await call('GET', '/v1/alarms', ghost)).status).toBe(401)
    expect((await call('POST', '/v1/alarms', ghost, rule(newAddress()))).status).toBe(401)
  })
})

describe('position snapshot', () => {
  it('follows the wallet’s balance whenever its portfolio is read, and leaves tokens missing from it alone', async () => {
    const wallet = await signedInWallet()
    const [held, gone] = [newAddress(), newAddress()]
    const now = Math.floor(Date.now() / 1000)
    await env.DB.batch(
      [held, gone].map((mint, i) =>
        env.DB.prepare(
          'INSERT INTO alarm_rules (id, wallet_address, mint, symbol, type, threshold_pct, window_min, level, ' +
            "enabled, balance, created_at) VALUES (?1, ?2, ?3, 'S', 'liquidity_drop', 25, 15, 'alarm', 1, '1', ?4)",
        ).bind(`snap-${i}-${now}-${wallet}`, wallet, mint, now),
      ),
    )
    fakeUpstreams({ holdings: [{ mint: held, symbol: 'HELD', balance: '42.5' }] })
    const response = await exports.default.fetch(`https://api.test/v1/wallets/${wallet}/portfolio`, {
      headers: { 'cf-connecting-ip': freshIp() },
    })
    expect(response.status).toBe(200)
    const rows = await env.DB.prepare('SELECT mint, balance FROM alarm_rules WHERE wallet_address = ?1')
      .bind(wallet)
      .all<{ mint: string; balance: string }>()
    const byMint = new Map(rows.results.map((r) => [r.mint, r.balance]))
    expect(byMint.get(held)).toBe('42.5')
    expect(byMint.get(gone)).toBe('1')
  })
})

describe('the watched-pool cap', () => {
  it('refuses a new token at 75 armed tokens, accepts an armed one, and lets a disabled rule wait', async () => {
    const filler = await signedInWallet()
    const now = Math.floor(Date.now() / 1000)
    // Rules elsewhere in this test file may be armed already; fill up to the cap exactly.
    const armedNow = await env.DB.prepare('SELECT COUNT(DISTINCT mint) AS n FROM alarm_rules WHERE enabled = 1').first<{
      n: number
    }>()
    const missing = MAX_ARMED_TOKENS - (armedNow?.n ?? 0)
    const fillerMints = Array.from({ length: missing }, () => newAddress())
    await env.DB.batch(
      fillerMints.map((mint, i) =>
        env.DB.prepare(
          'INSERT INTO alarm_rules (id, wallet_address, mint, symbol, type, threshold_pct, window_min, level, ' +
            "enabled, created_at) VALUES (?1, ?2, ?3, 'F', 'liquidity_drop', 25, 15, 'alarm', 1, ?4)",
        ).bind(`filler-${i}-${now}`, filler, mint, now),
      ),
    )

    const wallet = await signedInWallet()
    fakeUpstreams()
    const full = await call('POST', '/v1/alarms', wallet, rule(newAddress()))
    expect(full.status).toBe(503)
    expect(await errorCode(full)).toBe('watch_capacity_reached')

    // A token already armed by someone adds no pools.
    expect((await call('POST', '/v1/alarms', wallet, rule(fillerMints[0] ?? ''))).status).toBe(201)

    // A disabled rule takes a slot but no capacity; turning it on is refused while the watcher is full.
    const waiting = await call('POST', '/v1/alarms', wallet, rule(newAddress(), { enabled: false }))
    expect(waiting.status).toBe(201)
    const id = alarmRuleSchema.parse(await waiting.json()).id
    const enable = await call('PUT', `/v1/alarms/${id}`, wallet, { enabled: true })
    expect(enable.status).toBe(503)
    expect(await errorCode(enable)).toBe('watch_capacity_reached')

    // Room again once the filler's tokens are gone.
    await env.DB.prepare('DELETE FROM alarm_rules WHERE wallet_address = ?1').bind(filler).run()
    expect((await call('PUT', `/v1/alarms/${id}`, wallet, { enabled: true })).status).toBe(200)
  })
})

describe('devices', () => {
  const token = () => `fcm_${crypto.randomUUID().replace(/-/g, '')}:APA91b${'x'.repeat(100)}`

  it('registers a token, keeps one row when it registers again, and moves it to a new wallet', async () => {
    const first = await signedInWallet()
    const second = await signedInWallet()
    const fcmToken = token()
    const a = deviceResponseSchema.parse(await (await call('POST', '/v1/devices', first, { fcmToken })).json())
    const again = deviceResponseSchema.parse(
      await (await call('POST', '/v1/devices', first, { fcmToken, model: 'Redmi 10C', appVersion: '0.1.0' })).json(),
    )
    expect(again.id).toBe(a.id)
    const moved = deviceResponseSchema.parse(await (await call('POST', '/v1/devices', second, { fcmToken })).json())
    expect(moved.id).toBe(a.id)
    const row = await env.DB.prepare('SELECT wallet_address FROM devices WHERE fcm_token = ?1').bind(fcmToken).first()
    expect(row).toEqual({ wallet_address: second })
  })

  it('keeps the five most recent devices of a wallet', async () => {
    const wallet = await signedInWallet()
    for (let i = 0; i < 7; i++) {
      expect((await call('POST', '/v1/devices', wallet, { fcmToken: token() })).status).toBe(200)
    }
    const count = await env.DB.prepare('SELECT COUNT(*) AS n FROM devices WHERE wallet_address = ?1')
      .bind(wallet)
      .first<{ n: number }>()
    expect(count?.n).toBe(5)
  })

  it('refuses something that is not a push token', async () => {
    const wallet = await signedInWallet()
    for (const fcmToken of ['short', 'has spaces in it and is long enough', `bad/char${'x'.repeat(30)}`]) {
      expect((await call('POST', '/v1/devices', wallet, { fcmToken })).status).toBe(400)
    }
  })

  it('deletes only the wallet’s own device', async () => {
    const owner = await signedInWallet()
    const other = await signedInWallet()
    const { id } = deviceResponseSchema.parse(
      await (await call('POST', '/v1/devices', owner, { fcmToken: token() })).json(),
    )
    expect((await call('DELETE', `/v1/devices/${id}`, other)).status).toBe(404)
    expect((await call('DELETE', `/v1/devices/${id}`, owner)).status).toBe(204)
    expect((await call('DELETE', `/v1/devices/${id}`, owner)).status).toBe(404)
  })
})

describe('POST /v1/alarms/test', () => {
  const token = () => `fcm_${crypto.randomUUID().replace(/-/g, '')}:APA91b${'y'.repeat(100)}`

  it('says so when the wallet has no phone registered', async () => {
    const wallet = await signedInWallet()
    fakeUpstreams()
    const response = await call('POST', '/v1/alarms/test', wallet)
    expect(response.status).toBe(409)
    expect(await errorCode(response)).toBe('no_devices')
  })

  it('sends an alarm-level test push to every phone, naming an armed token', async () => {
    const wallet = await signedInWallet()
    const mint = newAddress()
    fakeUpstreams({ holdings: [{ mint, symbol: 'WIF', balance: '5' }] })
    await call('POST', '/v1/alarms', wallet, rule(mint))
    const tokens = [token(), token()]
    for (const fcmToken of tokens) await call('POST', '/v1/devices', wallet, { fcmToken })

    const response = await call('POST', '/v1/alarms/test', wallet)
    expect(response.status).toBe(200)
    expect(alarmTestResponseSchema.parse(await response.json())).toEqual({ devices: 2, delivered: 2, removed: 0 })
    expect(fcmSent.map((s) => s.token).sort()).toEqual([...tokens].sort())

    const data = fcmSent[0]?.data ?? {}
    expect(data.title).toBe('Test alarm for WIF')
    expect(data.channelId).toBe('exit_alarm_v1')
    expect(data.categoryId).toBe('exit_alarm')
    const body = pushBodySchema.parse(JSON.parse(data.body ?? ''))
    expect(body).toMatchObject({ type: 'test', ruleId: null, level: 'alarm', mint, symbol: 'WIF', simulated: false })
    // No wallet address in the payload (DATA.md §7).
    expect(JSON.stringify(data)).not.toContain(wallet)

    // One a minute.
    const second = await call('POST', '/v1/alarms/test', wallet)
    expect(second.status).toBe(429)
  })

  it('removes a phone FCM no longer knows', async () => {
    const wallet = await signedInWallet()
    const [alive, dead] = [token(), token()]
    fakeUpstreams({
      fcm: (t) =>
        t === dead
          ? json(
              {
                error: {
                  code: 404,
                  status: 'NOT_FOUND',
                  details: [
                    { '@type': 'type.googleapis.com/google.firebase.fcm.v1.FcmError', errorCode: 'UNREGISTERED' },
                  ],
                },
              },
              404,
            )
          : json({ name: 'ok' }),
    })
    await call('POST', '/v1/devices', wallet, { fcmToken: alive })
    await call('POST', '/v1/devices', wallet, { fcmToken: dead })
    const response = await call('POST', '/v1/alarms/test', wallet)
    expect(alarmTestResponseSchema.parse(await response.json())).toEqual({ devices: 2, delivered: 1, removed: 1 })
    const left = await env.DB.prepare('SELECT fcm_token FROM devices WHERE wallet_address = ?1').bind(wallet).all()
    expect(left.results).toEqual([{ fcm_token: alive }])
  })

  it('answers 502 when every send failed for another reason, and keeps the phones', async () => {
    const wallet = await signedInWallet()
    fakeUpstreams({ fcm: () => json({ error: { code: 400, status: 'INVALID_ARGUMENT' } }, 400) })
    await call('POST', '/v1/devices', wallet, { fcmToken: token() })
    const response = await call('POST', '/v1/alarms/test', wallet)
    expect(response.status).toBe(502)
    expect(await errorCode(response)).toBe('push_failed')
    const count = await env.DB.prepare('SELECT COUNT(*) AS n FROM devices WHERE wallet_address = ?1')
      .bind(wallet)
      .first<{ n: number }>()
    expect(count?.n).toBe(1)
  })
})
