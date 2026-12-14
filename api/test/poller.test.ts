import { env, exports } from 'cloudflare:workers'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  adminSimulateResponseSchema,
  alarmHistoryResponseSchema,
  alarmRuleSchema,
  errorEnvelopeSchema,
  healthResponseSchema,
  pushBodySchema,
} from '../src/contract'
import { utcDay } from '../src/db/usage'
import { upsertWalletAndReadProfile } from '../src/db/wallets'
import { runPoller } from '../src/poller/run'
import { encodeBase58 } from '../src/domain/solana-address'
import { issueSession } from '../src/lib/session'
import { resetFcmCaches } from '../src/services/fcm'
import { freshIp } from './siws-helpers'

// The poller end to end with CoinGecko, Google sign-in and FCM replaced by a fake `fetch`: pool list (E5), live
// pool state (E6), holdings before a firing (E1), the push. Each test uses fresh wallets, mints and pools.

const WSOL = 'So11111111111111111111111111111111111111112'
const newAddress = () => encodeBase58(crypto.getRandomValues(new Uint8Array(32)))
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

type PoolState = { sol: number; price: number; solPrice?: number } | 'missing'
type Fake = {
  mint: string
  pools: string[]
  state: Map<string, PoolState>
  e6Status?: number
  e1Status?: number
  holdings?: { mint: string; balance: string }[]
}

let fake: Fake
let fetchSpy: ReturnType<typeof vi.spyOn> | undefined
let fcmSent: Record<string, string>[] = []
let calls: string[] = []

function poolJson(mint: string, address: string, s: { sol: number; price: number; solPrice?: number }) {
  const solPrice = s.solPrice ?? 200
  const tokenBalance = (s.sol * solPrice) / s.price
  return {
    id: `solana_${address}`,
    type: 'pool',
    attributes: {
      address,
      name: 'TKN / SOL',
      reserve_in_usd: String(2 * s.sol * solPrice),
      base_token_balance: String(tokenBalance),
      quote_token_balance: String(s.sol),
      base_token_liquidity_usd: String(tokenBalance * s.price),
      quote_token_liquidity_usd: String(s.sol * solPrice),
      base_token_price_usd: String(s.price),
      quote_token_price_usd: String(solPrice),
      price_change_percentage: { m5: '0', m15: '0', h1: '0', h24: '0' },
    },
    relationships: {
      base_token: { data: { id: `solana_${mint}`, type: 'token' } },
      quote_token: { data: { id: `solana_${WSOL}`, type: 'token' } },
      dex: { data: { id: 'pumpswap', type: 'dex' } },
    },
  }
}

function fakeUpstreams() {
  fcmSent = []
  calls = []
  fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = new URL(String(input instanceof Request ? input.url : input))
    if (url.hostname === 'pro-api.coingecko.com') {
      calls.push(url.pathname)
      if (url.pathname.endsWith(`/tokens/${fake.mint}/pools`)) {
        return json({
          data: fake.pools.map((address, i) => ({
            attributes: { address, reserve_in_usd: String(1_000_000 - i) },
            relationships: {
              base_token: { data: { id: `solana_${fake.mint}` } },
              quote_token: { data: { id: `solana_${WSOL}` } },
            },
          })),
        })
      }
      if (url.pathname.includes('/pools/multi/')) {
        if (fake.e6Status) return json({ error: 'down' }, fake.e6Status)
        const asked = (url.pathname.split('/').at(-1) ?? '').split(',')
        const data = asked.flatMap((a) => {
          const s = fake.state.get(a)
          return s && s !== 'missing' ? [poolJson(fake.mint, a, s)] : []
        })
        return json({ data, included: [{ id: 'pumpswap', type: 'dex', attributes: { name: 'PumpSwap' } }] })
      }
      if (url.pathname.endsWith('/balances')) {
        if (fake.e1Status) return json({ error: 'down' }, fake.e1Status)
        const balances = (fake.holdings ?? []).map((h) => ({
          address: h.mint,
          symbol: 'TKN',
          name: 'Token',
          decimals: 6,
          balance_raw: '1',
          balance: h.balance,
          price_usd: '0.01',
          value_usd: '1',
          h24_price_change_percentage: '0',
          total_reserve_in_usd: '1000',
        }))
        return json({ data: { attributes: { balances } } })
      }
    }
    if (url.hostname === 'oauth2.googleapis.com') return json({ access_token: 'access', expires_in: 3599 })
    if (url.hostname === 'fcm.googleapis.com') {
      const body = JSON.parse(String(init?.body)) as { message: { data: Record<string, string> } }
      fcmSent.push(body.message.data)
      return json({ name: 'projects/x/messages/1' })
    }
    return json({ error: 'unexpected' }, 599)
  })
}

beforeEach(() => resetFcmCaches())
afterEach(async () => {
  fetchSpy?.mockRestore()
  fetchSpy = undefined
  // Rules of earlier tests would be polled again by the next test's runs.
  await env.DB.prepare('UPDATE alarm_rules SET enabled = 0').run()
})

type Setup = { wallet: string; mint: string; pool: string; ruleId: string }

async function setup(rule: { type?: string; thresholdPct?: number; level?: string; balance?: string | null } = {}) {
  const wallet = newAddress()
  const mint = newAddress()
  const pool = newAddress()
  const now = Math.floor(Date.now() / 1000)
  await upsertWalletAndReadProfile(env.DB, wallet, now)
  await env.DB.prepare(
    'INSERT INTO devices (id, wallet_address, fcm_token, model, app_version, created_at, last_seen_at) ' +
      'VALUES (?1, ?2, ?3, NULL, NULL, ?4, ?4)',
  )
    .bind(crypto.randomUUID(), wallet, `fcm-${crypto.randomUUID()}-token-for-tests`, now)
    .run()
  const ruleId = crypto.randomUUID()
  await env.DB.prepare(
    'INSERT INTO alarm_rules (id, wallet_address, mint, symbol, type, threshold_pct, window_min, level, enabled, ' +
      'balance, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 15, ?7, 1, ?8, ?9)',
  )
    .bind(
      ruleId,
      wallet,
      mint,
      'TKN',
      rule.type ?? 'liquidity_drop',
      rule.thresholdPct ?? 25,
      rule.level ?? 'alarm',
      rule.balance === undefined ? '1000000' : rule.balance,
      now,
    )
    .run()
  fake = { mint, pools: [pool], state: new Map([[pool, { sol: 100, price: 0.01 }]]), holdings: [] }
  fake.holdings = [{ mint, balance: '1000000' }]
  fakeUpstreams()
  return { wallet, mint, pool, ruleId } satisfies Setup
}

/** One poller run at `minute` minutes past a fixed start, with its background deliveries awaited. */
const START = Date.UTC(2026, 11, 13, 3, 1, 0)
async function run(minute: number) {
  const pending: Promise<unknown>[] = []
  const report = await runPoller(env, (p) => pending.push(p), START + minute * 60_000)
  await Promise.all(pending)
  return report
}

async function poolRow(pool: string) {
  return env.DB.prepare('SELECT minute_json, hourly_json, updated_at, dex FROM pool_state WHERE pool_address = ?1')
    .bind(pool)
    .first<{ minute_json: string; hourly_json: string; updated_at: number; dex: string }>()
}

async function events(wallet: string) {
  const { results } = await env.DB.prepare(
    'SELECT rule_id, headline, delivered, simulated, level FROM alarm_events WHERE wallet_address = ?1 ORDER BY fired_at',
  )
    .bind(wallet)
    .all<{ rule_id: string; headline: string; delivered: number; simulated: number; level: string }>()
  return results
}

async function ruleRow(id: string) {
  return env.DB.prepare('SELECT enabled, last_fired_at, pending_since FROM alarm_rules WHERE id = ?1')
    .bind(id)
    .first<{ enabled: number; last_fired_at: number | null; pending_since: number | null }>()
}

describe('the poller', () => {
  it('stores change-only samples, fires a sudden drain once and pushes it to the phone', async () => {
    const s = await setup()

    const first = await run(0)
    expect(first).toMatchObject({ skipped: null, tokens: 1, pools: 1, unknownPools: 0, fired: 0, listRefreshes: 1 })
    const stored = await poolRow(s.pool)
    expect(stored?.dex).toBe('pumpswap')
    expect(JSON.parse(stored?.minute_json ?? '[]')).toHaveLength(1)

    // Unchanged values are carried forward: no write, and the pool list is not fetched again.
    calls = []
    const second = await run(1)
    expect(second).toMatchObject({ poolsWritten: 0, listRefreshes: 0, fired: 0 })
    expect(calls.filter((c) => c.includes('/pools/multi/'))).toHaveLength(1)
    expect(calls.some((c) => c.endsWith('/pools'))).toBe(false)
    expect((await poolRow(s.pool))?.updated_at).toBe(stored?.updated_at)

    // 70 % of the SOL leaves: fires at once.
    fake.state.set(s.pool, { sol: 30, price: 0.01 })
    const third = await run(2)
    expect(third).toMatchObject({ fired: 1, poolsWritten: 1 })
    const fired = await events(s.wallet)
    expect(fired).toEqual([
      { rule_id: s.ruleId, headline: 'Liquidity fell 70% in 1 minute', delivered: 1, simulated: 0, level: 'alarm' },
    ])
    expect(fcmSent).toHaveLength(1)
    expect(fcmSent[0]?.title).toBe('TKN: liquidity fell 70% in 1 minute')
    expect(fcmSent[0]?.channelId).toBe('exit_alarm_v1')
    const body = pushBodySchema.parse(JSON.parse(fcmSent[0]?.body ?? '{}'))
    expect(body).toMatchObject({
      type: 'alarm',
      ruleId: s.ruleId,
      mint: s.mint,
      symbol: 'TKN',
      simulated: false,
      paperValueUsd: 10000,
    })
    expect(body.exitValueUsd).toBeGreaterThan(0)
    expect((await ruleRow(s.ruleId))?.last_fired_at).toBe(Math.floor(START / 1000) + 120)

    // Still drained next minute: the debounce keeps it quiet.
    fake.state.set(s.pool, { sol: 10, price: 0.01 })
    expect((await run(3)).fired).toBe(0)
    expect(await events(s.wallet)).toHaveLength(1)

    const health = healthResponseSchema.parse(await (await exports.default.fetch('https://api.test/v1/health')).json())
    expect(health.pollerLastRunAt).not.toBeNull()
  })

  it('confirms a smaller drop on the next run, and forgets it when liquidity recovers', async () => {
    const s = await setup({ thresholdPct: 25 })
    await run(0)
    fake.state.set(s.pool, { sol: 70, price: 0.01 })
    expect(await run(1)).toMatchObject({ fired: 0, pending: 1 })
    expect((await ruleRow(s.ruleId))?.pending_since).toBe(Math.floor(START / 1000) + 60)
    fake.state.set(s.pool, { sol: 99, price: 0.01 })
    expect(await run(2)).toMatchObject({ fired: 0, pending: 0 })
    expect((await ruleRow(s.ruleId))?.pending_since).toBeNull()

    fake.state.set(s.pool, { sol: 70, price: 0.01 })
    await run(3)
    fake.state.set(s.pool, { sol: 69, price: 0.01 })
    expect((await run(4)).fired).toBe(1)
  })

  it('never fires on missing data and survives a failing CoinGecko', async () => {
    const s = await setup()
    await run(0)
    fake.state.set(s.pool, 'missing')
    expect(await run(1)).toMatchObject({ unknownPools: 1, fired: 0 })
    fake.e6Status = 500
    expect(await run(2)).toMatchObject({ failedBatches: 1, unknownPools: 1, fired: 0 })
    expect(await events(s.wallet)).toHaveLength(0)
  })

  it('keeps watching, at half pace, when the app has spent the daily credit budget', async () => {
    const day = utcDay(Date.now())
    const previous = await env.DB.prepare('SELECT coingecko_calls AS n FROM usage_daily WHERE day = ?1')
      .bind(day)
      .first<{ n: number }>()
    const s = await setup()
    await run(0)
    await env.DB.prepare(
      'INSERT INTO usage_daily (day, coingecko_calls) VALUES (?1, 15200) ON CONFLICT (day) DO UPDATE SET coingecko_calls = 15200',
    )
      .bind(day)
      .run()
    try {
      fake.state.set(s.pool, { sol: 10, price: 0.01 })
      // START is at minute 1: odd minutes are the skipped ones.
      expect((await run(2)).skipped).toBe('credit_reduced')
      expect(await run(3)).toMatchObject({ skipped: null, unknownPools: 0, failedBatches: 0, fired: 1 })
      expect(await events(s.wallet)).toHaveLength(1)
    } finally {
      await env.DB.prepare('UPDATE usage_daily SET coingecko_calls = ?2 WHERE day = ?1')
        .bind(day, previous?.n ?? 0)
        .run()
    }
  })

  it('does not fire when only the SOL price falls', async () => {
    const s = await setup({ thresholdPct: 20 })
    await run(0)
    fake.state.set(s.pool, { sol: 100, price: 0.006, solPrice: 120 })
    expect(await run(1)).toMatchObject({ fired: 0 })
    expect(await events(s.wallet)).toHaveLength(0)
  })

  it('turns the rule off instead of firing when the wallet no longer holds the token', async () => {
    const s = await setup()
    await run(0)
    fake.holdings = []
    fake.state.set(s.pool, { sol: 10, price: 0.01 })
    expect(await run(1)).toMatchObject({ fired: 0, disabled: 1 })
    expect((await ruleRow(s.ruleId))?.enabled).toBe(0)
    expect(fcmSent).toHaveLength(0)
  })

  it('does not take an old copy of the holdings as proof that the token was sold', async () => {
    const s = await setup()
    await run(0)
    // CoinGecko is down for holdings; the only copy is an hour old and does not list the token.
    const hourAgo = Date.now() - 60 * 60 * 1000
    await env.DB.prepare('INSERT OR REPLACE INTO cache (key, value, expires_at) VALUES (?1, ?2, ?3)')
      .bind(`cg:e1:${s.wallet}`, JSON.stringify({ storedAt: hourAgo, value: [] }), Math.floor(Date.now() / 1000) + 3600)
      .run()
    fake.e1Status = 500
    fake.state.set(s.pool, { sol: 10, price: 0.01 })
    expect(await run(1)).toMatchObject({ fired: 1, disabled: 0 })
    expect((await ruleRow(s.ruleId))?.enabled).toBe(1)
    expect(fcmSent).toHaveLength(1)
  })

  it('stores a silent alarm without pushing it', async () => {
    const s = await setup({ level: 'silent' })
    await run(0)
    fake.state.set(s.pool, { sol: 10, price: 0.01 })
    expect((await run(1)).fired).toBe(1)
    expect(await events(s.wallet)).toMatchObject([{ delivered: 0, level: 'silent' }])
    expect(fcmSent).toHaveLength(0)
  })
})

async function call(method: string, path: string, headers: Record<string, string>, body?: unknown) {
  return exports.default.fetch(`https://api.test${path}`, {
    method,
    headers: { 'content-type': 'application/json', 'cf-connecting-ip': freshIp(), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}
const admin = { authorization: `Bearer ${env.ADMIN_TOKEN}` }
async function session(wallet: string) {
  const { token } = await issueSession(env, wallet, Math.floor(Date.now() / 1000))
  return { authorization: `Bearer ${token}` }
}

describe('POST /v1/admin/simulate', () => {
  it('refuses without the admin token', async () => {
    const s = await setup()
    const body = { wallet: s.wallet, mint: s.mint }
    expect((await call('POST', '/v1/admin/simulate', {}, body)).status).toBe(401)
    expect((await call('POST', '/v1/admin/simulate', { authorization: 'Bearer wrong' }, body)).status).toBe(401)
    expect((await call('POST', '/v1/admin/simulate', await session(s.wallet), body)).status).toBe(401)
  })

  it('needs an armed rule and a stored reading', async () => {
    const s = await setup()
    const none = await call('POST', '/v1/admin/simulate', admin, { wallet: s.wallet, mint: newAddress() })
    expect(errorEnvelopeSchema.parse(await none.json()).error.code).toBe('no_armed_rule')
    const early = await call('POST', '/v1/admin/simulate', admin, { wallet: s.wallet, mint: s.mint })
    expect(errorEnvelopeSchema.parse(await early.json()).error.code).toBe('no_samples')
  })

  it('sends a simulated alarm through the real path without touching the rule', async () => {
    const s = await setup()
    // The simulation runs at the real time, so the poller's reading is taken a minute before it.
    await runPoller(env, () => undefined, Date.now() - 60_000)
    const response = await call('POST', '/v1/admin/simulate', admin, { wallet: s.wallet, mint: s.mint })
    expect(response.status).toBe(200)
    const result = adminSimulateResponseSchema.parse(await response.json())
    expect(result.results).toEqual([
      expect.objectContaining({
        ruleId: s.ruleId,
        outcome: 'fired',
        headline: 'Simulated: liquidity fell 60% in 1 minute',
        devices: 1,
        delivered: 1,
      }),
    ])
    expect(fcmSent[0]?.title).toBe('Simulated: TKN liquidity fell 60% in 1 minute')
    expect(pushBodySchema.parse(JSON.parse(fcmSent[0]?.body ?? '{}')).simulated).toBe(true)
    expect(await ruleRow(s.ruleId)).toEqual({ enabled: 1, last_fired_at: null, pending_since: null })

    // A small drop is reported as needing a second sample; a dump moves the price.
    const small = adminSimulateResponseSchema.parse(
      await (await call('POST', '/v1/admin/simulate', admin, { wallet: s.wallet, mint: s.mint, dropPct: 30 })).json(),
    )
    expect(small.results[0]?.outcome).toBe('needs_confirmation')

    const history = alarmHistoryResponseSchema.parse(
      await (await call('GET', '/v1/alarms/history', await session(s.wallet))).json(),
    )
    expect(history.events).toHaveLength(1)
    expect(history.events[0]).toMatchObject({ simulated: true, symbol: 'TKN', ruleId: s.ruleId, level: 'alarm' })
    expect(history.events[0]?.paperValueUsd).toBe(10000)
  })
})

describe('history and snooze', () => {
  it('lists only the wallet’s own events, newest first', async () => {
    const s = await setup()
    await run(0)
    fake.state.set(s.pool, { sol: 10, price: 0.01 })
    await run(1)
    const other = await setup()
    const mine = alarmHistoryResponseSchema.parse(
      await (await call('GET', '/v1/alarms/history', await session(s.wallet))).json(),
    )
    expect(mine.events.map((e) => e.headline)).toEqual(['Liquidity fell 90% in 1 minute'])
    const theirs = alarmHistoryResponseSchema.parse(
      await (await call('GET', '/v1/alarms/history', await session(other.wallet))).json(),
    )
    expect(theirs.events).toEqual([])
    expect((await call('GET', '/v1/alarms/history', {})).status).toBe(401)
  })

  it('snoozes for 15 minutes and keeps the poller quiet meanwhile', async () => {
    const s = await setup()
    const response = await call('POST', `/v1/alarms/${s.ruleId}/snooze`, await session(s.wallet))
    expect(response.status).toBe(200)
    const rule = alarmRuleSchema.parse(await response.json())
    expect(rule.enabled).toBe(true)
    const until = Date.parse(rule.snoozedUntil ?? '')
    expect(until - Date.now()).toBeGreaterThan(14 * 60_000)
    expect(until - Date.now()).toBeLessThanOrEqual(15 * 60_000)

    const other = await setup()
    expect((await call('POST', `/v1/alarms/${s.ruleId}/snooze`, await session(other.wallet))).status).toBe(404)

    // The poller's clock is set to the real time here, inside the snooze.
    fake = { ...fake, mint: s.mint, pools: [s.pool], state: new Map([[s.pool, { sol: 100, price: 0.01 }]]) }
    const pending: Promise<unknown>[] = []
    await runPoller(env, (p) => pending.push(p), Date.now())
    fake.state.set(s.pool, { sol: 10, price: 0.01 })
    const report = await runPoller(env, (p) => pending.push(p), Date.now() + 60_000)
    expect(report.fired).toBe(0)
  })
})
