import { env, exports } from 'cloudflare:workers'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { errorEnvelopeSchema, tokenChartSchema, tokenDetailSchema } from '../src/contract'
import { encodeBase58 } from '../src/domain/solana-address'
import e3 from './fixtures/e3-beat-token.json'
import e4 from './fixtures/e4-beat-info.json'
import e5 from './fixtures/e5-beat-pools.json'
import e6 from './fixtures/e6-beat-pools.json'
import e7 from './fixtures/e7-beat-holders.json'

// Route tests for GET /v1/tokens/:mint and /chart with CoinGecko replaced by a fake `fetch`. The fixtures are
// trimmed live answers for BEAT (a PumpSwap token) from 2026-12-13. The in-isolate cache outlives a test, so every
// test renames the token, its pools and the wallet to fresh random addresses.

const BEAT = '3yEaiiDXzAsvSkEpoksMH6UPMhoMym1bwDTfqyd4pump'
const HOLDER_2 = '8fBWb8kEDqqBLwYSb5shzmFcceJoPmcFUySq3Ec3sieW'
const POOLS = [
  '12y22NrWKkEM7evms59xr8VFcBoLu1aqspmtv77DQXv2',
  'EPkvEGjiavXW1qEMkuktppg7rQciBjAo1JR63HnwFByN',
  '2g4BjmWjZ8z8yT9UmUJxmtbuRWFB4VRfP5tadoRMuq7v',
  'Dcdxjzr5joPq8rHcgyNcUuQxEUJMABvHzhM9b8tVbkqw',
  '5cKPibDy9WsTaewfTMyPbA3GsLzvPsonzGMLvmsZvJER',
  '6c6CrcKQhk3bnm3Te62ohqMPfay2CtESefrwva2kYyiY',
  '2aaN61xtzQifx7paAPYmZr7CUo2uFpUyRYGx1R8HAB1y',
]

const freshAddress = () => encodeBase58(crypto.getRandomValues(new Uint8Array(32)))

type Names = { mint: string; wallet: string; rename: (fixture: unknown) => unknown; pool: (address: string) => string }

function names(): Names {
  const map = new Map<string, string>([
    [BEAT, freshAddress()],
    [HOLDER_2, freshAddress()],
    ...POOLS.map((p): [string, string] => [p, freshAddress()]),
  ])
  const rename = (fixture: unknown) => {
    let text = JSON.stringify(fixture)
    for (const [from, to] of map) text = text.replaceAll(from, to)
    return JSON.parse(text) as unknown
  }
  return {
    mint: map.get(BEAT) as string,
    wallet: map.get(HOLDER_2) as string,
    rename,
    pool: (p) => map.get(p) as string,
  }
}

// The wallet's E1 row and E2 record are built from the E7 numbers for holder #2 (not fetched): 28,066,964.4 BEAT.
function e1For(n: Names) {
  return {
    data: {
      attributes: {
        balances: [
          {
            address: n.mint,
            symbol: 'BEAT',
            name: 'Heartbeat',
            decimals: 6,
            balance_raw: '28066964405103',
            balance: '28066964.405103',
            price_usd: '0.001529678937',
            value_usd: '42933.444276',
            h24_price_change_percentage: '151.2',
            total_reserve_in_usd: '103064.813',
          },
        ],
      },
    },
  }
}

function e2For(n: Names) {
  return {
    data: {
      attributes: {
        token_stats: [
          {
            address: n.mint,
            realized_pnl_usd: '1200.5',
            unrealized_pnl_usd: '25000',
            average_buy_price_usd: '0.0006',
            total_buy_count: 4,
            total_sell_count: 1,
          },
        ],
      },
    },
  }
}

const candles = {
  data: {
    attributes: {
      ohlcv_list: [
        [1797148800, 0.0015, 0.0016, 0.0015, 0.00152, 1000],
        [1797147900, 0.0014, 0.0015, 0.0014, 0.0015, 900],
      ],
    },
  },
}

type Upstream = { status: number; body?: unknown }
type Route = 'e1' | 'e2' | 'e3' | 'e4' | 'e5' | 'e6' | 'e7' | 'e8'
let fetchSpy: ReturnType<typeof vi.spyOn> | undefined
let calls: string[] = []

function routeOf(url: URL): Route {
  const p = url.pathname
  if (p.endsWith('/balances')) return 'e1'
  if (p.endsWith('/pnl')) return 'e2'
  if (p.includes('/tokens/multi/')) return 'e3'
  if (p.endsWith('/info')) return 'e4'
  if (p.endsWith('/pools')) return 'e5'
  if (p.includes('/pools/multi/')) return 'e6'
  if (p.endsWith('/top_holders')) return 'e7'
  return 'e8'
}

function fakeCoinGecko(n: Names, overrides: Partial<Record<Route, Upstream>> = {}) {
  calls = []
  const happy: Record<Route, Upstream> = {
    e1: { status: 200, body: e1For(n) },
    e2: { status: 200, body: e2For(n) },
    e3: { status: 200, body: n.rename(e3) },
    e4: { status: 200, body: n.rename(e4) },
    e5: { status: 200, body: n.rename(e5) },
    e6: { status: 200, body: n.rename(e6) },
    e7: { status: 200, body: n.rename(e7) },
    e8: { status: 200, body: candles },
  }
  fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = new URL(input instanceof Request ? input.url : String(input))
    const route = routeOf(url)
    calls.push(route)
    const { status, body } = overrides[route] ?? happy[route]
    return new Response(body === undefined ? null : JSON.stringify(body), { status })
  })
}

const get = (path: string) => exports.default.fetch(`https://api.test${path}`)

afterEach(() => {
  fetchSpy?.mockRestore()
  fetchSpy = undefined
})

describe('GET /v1/tokens/:mint', () => {
  it('returns Level-1 exit value, signals, pools, rank and PnL for a held PumpSwap token', async () => {
    const n = names()
    fakeCoinGecko(n)
    const res = await get(`/v1/tokens/${n.mint}?wallet=${n.wallet}`)
    expect(res.status).toBe(200)
    const body = tokenDetailSchema.parse(await res.json())

    expect(body.symbol).toBe('BEAT')
    expect(body.name).toBe('Heartbeat')
    expect(body.iconUrl).toBe('https://assets.geckoterminal.com/ydccg37chrfbx0035csqi1msfssd')
    expect(body.priceUsd).toBe(0.00152968)
    expect(body.change24hPct).toBe(151.2)
    expect(body.unavailable).toEqual([])

    // Hand-checked: $42,933 split over five pools holding $243,806 on the sell side returns about $36,123.
    expect(body.position?.balance).toBe('28066964.405103')
    expect(body.position?.paperValueUsd).toBe(42_933.44)
    expect(body.position?.exitValueUsd).toBeCloseTo(36_123.49, 0)
    expect(body.position?.gapPct).toBeCloseTo(15.86, 1)
    expect(body.grade).toBe('tight')
    expect(body.method).toBe('level1')
    // Meteora pools (concentrated, low) carry 69 % of the sell.
    expect(body.confidence).toBe('low')

    // Five largest pools by reserve (of seven): the BEATDOG curve and the small Meteora pool are left out.
    expect(body.pools.map((p) => [p.dexName, p.model, p.sharePct])).toEqual([
      ['Meteora', 'concentrated', 40.7],
      ['PumpSwap', 'constant_product', 22.87],
      ['Meteora', 'concentrated', 28.27],
      ['Raydium (CLMM)', 'concentrated', 2.58],
      ['Meteora DLMM Pro', 'concentrated', 5.59],
    ])
    expect(body.pools[1]).toMatchObject({ dexId: 'pumpswap', confidence: 'high', pairLabel: 'BEAT / SOL' })
    expect(body.pools[1]?.sellSideUsd).toBe(55_747.41)
    expect(body.pools[1]?.reserveUsd).toBe(111_503.48)
    expect(body.pools[1]?.volume24hUsd).toBe(6_299_481.26)

    const signal = (id: string) => body.signals.find((s) => s.id === id)
    expect(signal('liquidity')).toMatchObject({ tone: 'neutral', value: 243_806.02 })
    expect(signal('liquidity')?.params.change1hPct).toBeNull()
    expect(signal('sell_pressure')?.params).toMatchObject({ buys: 2_336, sells: 2_739 })
    expect(signal('sell_pressure')?.tone).toBe('neutral')
    expect(signal('holders_top10')).toMatchObject({ tone: 'good', value: 22.52 })
    expect(signal('your_rank')).toMatchObject({ value: 2, params: { rank: 2, sharePct: 2.97 } })
    expect(signal('mint_authority')?.tone).toBe('good')
    expect(signal('freeze_authority')?.tone).toBe('good')
    expect(signal('honeypot')).toBeUndefined()
    expect(signal('trust_score')).toMatchObject({ tone: 'good', value: 62 })
    expect(signal('dev_holding')).toMatchObject({ tone: 'good', value: 0 })

    expect(body.pnl).toEqual({
      realizedUsd: 1_200.5,
      unrealizedUsd: 25_000,
      unrealizedPct: expect.closeTo(148.45, 1),
      costBasisUsd: 16_840.18,
      averageBuyPriceUsd: 0.0006,
      buyCount: 4,
      sellCount: 1,
    })
    expect(calls.sort()).toEqual(['e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7'])
  })

  it('without a wallet leaves out the position, rank and PnL and spends no credit on them', async () => {
    const n = names()
    fakeCoinGecko(n)
    const body = tokenDetailSchema.parse(await (await get(`/v1/tokens/${n.mint}`)).json())
    expect(body.wallet).toBeNull()
    expect(body.position).toBeNull()
    expect(body.grade).toBeNull()
    expect(body.pnl).toBeNull()
    expect(body.signals.some((s) => s.id === 'your_rank')).toBe(false)
    expect(body.change24hPct).toBe(151.13) // from the largest pool, as no position says otherwise
    expect(calls.sort()).toEqual(['e3', 'e4', 'e5', 'e6'])
  })

  it('serves the rest of the payload when the security call fails', async () => {
    const n = names()
    fakeCoinGecko(n, { e4: { status: 500 } })
    const res = await get(`/v1/tokens/${n.mint}?wallet=${n.wallet}`)
    expect(res.status).toBe(200)
    const body = tokenDetailSchema.parse(await res.json())
    expect(body.unavailable).toEqual(['security'])
    expect(body.method).toBe('level1')
    expect(body.pools.length).toBe(5)
    expect(body.signals.map((s) => s.id)).toEqual(['liquidity', 'sell_pressure', 'your_rank'])
    expect(body.pnl).not.toBeNull()
    // 500s are retried twice before the block gives up.
    expect(calls.filter((c) => c === 'e4').length).toBe(3)
  })

  it('falls back to Level 0 when the pools cannot be loaded', async () => {
    const n = names()
    fakeCoinGecko(n, { e6: { status: 400 } })
    const body = tokenDetailSchema.parse(await (await get(`/v1/tokens/${n.mint}?wallet=${n.wallet}`)).json())
    expect(body.unavailable).toEqual(['pools'])
    expect(body.pools).toEqual([])
    expect(body.method).toBe('level0')
    expect(body.confidence).toBe('low')
    // Level 0 with the wallet's token-side reserve: about $30,217, a 29.6 % gap.
    expect(body.position?.exitValueUsd).toBeCloseTo(30_217.16, 0)
    expect(body.grade).toBe('trapped')
    expect(body.signals.some((s) => s.id === 'liquidity')).toBe(false)
    expect(body.signals.some((s) => s.id === 'holders_top10')).toBe(true)
  })

  it('keeps the response when the token, holders, PnL and wallet calls fail', async () => {
    const n = names()
    fakeCoinGecko(n, { e1: { status: 400 }, e2: { status: 400 }, e3: { status: 400 }, e7: { status: 400 } })
    const res = await get(`/v1/tokens/${n.mint}?wallet=${n.wallet}`)
    expect(res.status).toBe(200)
    const body = tokenDetailSchema.parse(await res.json())
    expect(body.unavailable).toEqual(['token', 'holders', 'pnl', 'position'])
    expect(body.position).toBeNull()
    expect(body.pnl).toBeNull()
    expect(body.pools.length).toBe(5)
    // No name anywhere: the shortened mint stands in.
    expect(body.symbol).toBe(`${n.mint.slice(0, 4)}…${n.mint.slice(-4)}`)
  })

  it('fails with 502 only when every core block fails and there is no position', async () => {
    const n = names()
    fakeCoinGecko(n, { e3: { status: 400 }, e4: { status: 400 }, e5: { status: 400 } })
    const res = await get(`/v1/tokens/${n.mint}`)
    expect(res.status).toBe(502)
    expect(errorEnvelopeSchema.parse(await res.json()).error.code).toBe('upstream_error')
  })

  it('answers 404 for a token CoinGecko does not know', async () => {
    const n = names()
    fakeCoinGecko(n, {
      e3: { status: 200, body: { data: [] } },
      e4: { status: 404 },
      e5: { status: 404 },
    })
    const res = await get(`/v1/tokens/${n.mint}`)
    expect(res.status).toBe(404)
    expect(errorEnvelopeSchema.parse(await res.json()).error.code).toBe('token_not_found')
  })

  it('grades a honeypot as no exit', async () => {
    const n = names()
    const info = n.rename(e4) as { data: { attributes: Record<string, unknown> } }
    info.data.attributes.is_honeypot = true
    fakeCoinGecko(n, { e4: { status: 200, body: info } })
    const body = tokenDetailSchema.parse(await (await get(`/v1/tokens/${n.mint}?wallet=${n.wallet}`)).json())
    expect(body.grade).toBe('no_exit')
    expect(body.method).toBe('honeypot')
    expect(body.position?.exitValueUsd).toBe(0)
    expect(body.signals.find((s) => s.id === 'honeypot')?.tone).toBe('bad')
  })

  it("reports the liquidity change against the poller's stored samples", async () => {
    const n = names()
    fakeCoinGecko(n)
    const now = Math.floor(Date.now() / 1000)
    // The PumpSwap pool held $80,000 on the sell side 70 minutes ago; it holds $55,747.41 now.
    await env.DB.prepare(
      'INSERT INTO pool_state (pool_address, mint, dex, minute_json, hourly_json, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)',
    )
      .bind(
        n.pool(POOLS[0] as string),
        n.mint,
        'pumpswap',
        JSON.stringify([[now - 4_200, 1_400, 80_000, 0.0016, 75_000]]),
        '[]',
        now,
      )
      .run()
    const body = tokenDetailSchema.parse(await (await get(`/v1/tokens/${n.mint}`)).json())
    const liquidity = body.signals.find((s) => s.id === 'liquidity')
    expect(liquidity?.params.change1hPct).toBe(-30.32)
    expect(liquidity?.params.change24hPct).toBeNull()
    expect(liquidity?.tone).toBe('bad')
  })

  it('serves a second request from cache', async () => {
    const n = names()
    fakeCoinGecko(n)
    await get(`/v1/tokens/${n.mint}?wallet=${n.wallet}`)
    const before = calls.length
    const res = await get(`/v1/tokens/${n.mint}?wallet=${n.wallet}`)
    expect(res.status).toBe(200)
    expect(calls.length).toBe(before)
  })

  it('validates the mint and the wallet before calling CoinGecko', async () => {
    const n = names()
    fakeCoinGecko(n)
    expect((await get('/v1/tokens/not-a-mint')).status).toBe(400)
    const bad = await get(`/v1/tokens/${n.mint}?wallet=nope`)
    expect(bad.status).toBe(400)
    expect(errorEnvelopeSchema.parse(await bad.json()).error.code).toBe('invalid_address')
    expect(calls).toEqual([])
  })

  it('treats native SOL as always liquid, with no door signals', async () => {
    const n = names()
    fakeCoinGecko(n, { e5: { status: 200, body: { data: [] } } })
    const res = await get('/v1/tokens/11111111111111111111111111111111')
    const body = tokenDetailSchema.parse(await res.json())
    expect(body.symbol).toBe('SOL')
    expect(body.name).toBe('Solana')
    expect(body.grade).toBe('liquid')
    expect(body.method).toBe('known_liquid')
    expect(body.signals).toEqual([])
    // SOL data is read under wrapped SOL; its security facts are not fetched at all.
    expect(calls).not.toContain('e4')
  })
})

describe('GET /v1/tokens/:mint/chart', () => {
  it('returns closes oldest first for 24h by default and 7d on request', async () => {
    const n = names()
    fakeCoinGecko(n)
    const day = tokenChartSchema.parse(await (await get(`/v1/tokens/${n.mint}/chart`)).json())
    expect(day.range).toBe('24h')
    expect(day.points).toEqual([
      { t: 1797147900_000, priceUsd: 0.0015 },
      { t: 1797148800_000, priceUsd: 0.00152 },
    ])
    const url = new URL(String(fetchSpy?.mock.calls[0]?.[0]))
    expect(url.pathname).toBe(`/api/v3/onchain/networks/solana/tokens/${n.mint}/ohlcv/minute`)
    expect(Object.fromEntries(url.searchParams)).toEqual({ aggregate: '15', limit: '96', currency: 'usd' })

    const week = tokenChartSchema.parse(await (await get(`/v1/tokens/${n.mint}/chart?range=7d`)).json())
    expect(week.range).toBe('7d')
    expect(String(fetchSpy?.mock.calls[1]?.[0])).toContain('/ohlcv/hour?aggregate=1&limit=168')
  })

  it('rejects an unknown range and returns an empty chart for an unknown token', async () => {
    const n = names()
    fakeCoinGecko(n, { e8: { status: 404 } })
    expect((await get(`/v1/tokens/${n.mint}/chart?range=1y`)).status).toBe(400)
    const empty = tokenChartSchema.parse(await (await get(`/v1/tokens/${n.mint}/chart`)).json())
    expect(empty.points).toEqual([])
  })
})
