import { env, exports } from 'cloudflare:workers'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { errorEnvelopeSchema, portfolioSchema } from '../src/contract'
import { utcDay } from '../src/db/usage'
import mixed from './fixtures/e1-wallet-mixed.json'
import small from './fixtures/e1-wallet-small.json'
import tokens from './fixtures/e3-tokens-multi.json'

// Route tests with CoinGecko replaced by a fake `fetch`: no network, no credits. Each test uses its own wallet
// address because the in-isolate cache outlives a single test.

type Upstream = { status: number; body?: unknown }
let fetchSpy: ReturnType<typeof vi.spyOn>
let calls: string[]

function fakeCoinGecko(respond: (url: URL) => Upstream) {
  calls = []
  fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = new URL(input instanceof Request ? input.url : String(input))
    calls.push(url.pathname)
    const { status, body } = respond(url)
    return new Response(body === undefined ? null : JSON.stringify(body), { status })
  })
}

const happy = (wallet: unknown) => (url: URL) =>
  url.pathname.includes('/tokens/multi/') ? { status: 200, body: tokens } : { status: 200, body: wallet }

const get = (path: string) => exports.default.fetch(`https://api.test${path}`)

beforeEach(() => {
  calls = []
})

afterEach(() => {
  fetchSpy?.mockRestore()
})

describe('GET /v1/wallets/:address/portfolio', () => {
  it('returns live holdings with paper value, exit value and grades', async () => {
    fakeCoinGecko(happy(mixed))
    const res = await get('/v1/wallets/87rRdssFiTJKY4MGARa4G5vQ31hmR7MxSmhzeaJ5AAxJ/portfolio')
    expect(res.status).toBe(200)
    const body = portfolioSchema.parse(await res.json())
    expect(body.source).toBe('live')
    expect(body.address).toBe('87rRdssFiTJKY4MGARa4G5vQ31hmR7MxSmhzeaJ5AAxJ')
    expect(body.holdings.length).toBe(15) // the three smallest are $1.6–1.7: not dust
    expect(new Set(body.holdings.map((h) => h.grade))).toEqual(new Set(['liquid', 'thin', 'tight', 'trapped']))
    // Icons come from E3 by mint; native SOL borrows wrapped SOL's.
    expect(body.holdings.find((h) => h.symbol === 'USDC')?.iconUrl).toContain('USDC.png')
    expect(body.holdings.find((h) => h.symbol === 'SOL')?.iconUrl).toContain('solana.jpg')
    expect(body.holdings.find((h) => h.symbol === 'TROLL')?.iconUrl).toBeNull()

    const e1 = calls.filter((p) => p.endsWith('/balances'))
    expect(e1).toEqual(['/api/v3/onchain/wallets/87rRdssFiTJKY4MGARa4G5vQ31hmR7MxSmhzeaJ5AAxJ/balances'])
    const request = fetchSpy.mock.calls[0]
    const url = new URL(String(request?.[0]))
    expect(Object.fromEntries(url.searchParams)).toEqual({
      networks: 'solana',
      sort: 'value_usd_desc',
      per_page: '100',
      page: '1',
    })
    const headers = new Headers((request?.[1] as RequestInit | undefined)?.headers)
    expect(headers.get('x-cg-pro-api-key')).toBe('test')
  })

  it('serves a second call within 60 s from cache, without calling CoinGecko again', async () => {
    const address = '93fJBbpiErvKNY9yipK4XkGAnE2TkR9VRezNg48KD3Jz'
    fakeCoinGecko(happy(small))
    const first = portfolioSchema.parse(await (await get(`/v1/wallets/${address}/portfolio`)).json())
    const callsAfterFirst = calls.length
    const second = portfolioSchema.parse(await (await get(`/v1/wallets/${address}/portfolio`)).json())
    expect(first.source).toBe('live')
    expect(second.source).toBe('cache')
    expect(second.updatedAt).toBe(first.updatedAt)
    expect(calls.length).toBe(callsAfterFirst)
    // Token metadata was stored on the first call, so the second asked for nothing.
    expect(calls.filter((p) => p.includes('/tokens/multi/')).length).toBeLessThanOrEqual(1)
  })

  it('leaves dust out by default and shows it with includeDust=1', async () => {
    fakeCoinGecko(happy(small))
    const hidden = portfolioSchema.parse(
      await (await get('/v1/wallets/4JUBudmDFSUm8PCXUy7CcR689nvFb7EUTMXoRCqhES9d/portfolio')).json(),
    )
    const shown = portfolioSchema.parse(
      await (await get('/v1/wallets/4JUBudmDFSUm8PCXUy7CcR689nvFb7EUTMXoRCqhES9d/portfolio?includeDust=1')).json(),
    )
    expect(hidden.dustHiddenCount).toBe(1)
    expect(shown.dustHiddenCount).toBe(0)
    expect(shown.holdings.length).toBe(hidden.holdings.length + 1)
    expect(shown.paperTotalUsd).toBe(hidden.paperTotalUsd)
  })

  it('rejects invalid addresses with 400 before any upstream call', async () => {
    fakeCoinGecko(happy(small))
    for (const bad of [
      'hello',
      '0x9642b23ed1e01df1092b92641051881a322f5d4e',
      '87rRdssFiTJKY4MGARa4G5vQ31hmR7MxSmhzeaJ5AAx0',
    ]) {
      const res = await get(`/v1/wallets/${bad}/portfolio`)
      expect(res.status).toBe(400)
      expect(errorEnvelopeSchema.parse(await res.json()).error.code).toBe('invalid_address')
    }
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('rejects an unknown includeDust value with 400', async () => {
    fakeCoinGecko(happy(small))
    const res = await get('/v1/wallets/Kv7wCWkSEMtQAh7zoHGpXQp7GzTpSK9m8iQL9qC7jWZ/portfolio?includeDust=yes')
    expect(res.status).toBe(400)
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('retries CoinGecko 5xx, then answers 502 with the error envelope', async () => {
    fakeCoinGecko(() => ({ status: 503 }))
    const res = await get('/v1/wallets/JBPFVw5TimromsR3bPPTgaM7PH3psGMCPPdiFr5qj9cq/portfolio')
    expect(res.status).toBe(502)
    expect(errorEnvelopeSchema.parse(await res.json()).error.code).toBe('upstream_error')
    expect(calls.length).toBe(3) // first try + 2 retries
  })

  it('answers 503 upstream_busy when CoinGecko keeps rate-limiting us', async () => {
    fakeCoinGecko(() => ({ status: 429 }))
    const res = await get('/v1/wallets/ySW6RVSJNNuGqG2TcUyCgoNnfFSRAiKfwCBr724kC4v/portfolio')
    expect(res.status).toBe(503)
    expect(errorEnvelopeSchema.parse(await res.json()).error.code).toBe('upstream_busy')
  })

  it('does not retry a CoinGecko 4xx', async () => {
    fakeCoinGecko(() => ({ status: 404, body: { status: { error_code: 404, error_message: 'not found' } } }))
    const res = await get('/v1/wallets/9Za4f5sTCpkVbcg1du4WWYr9mimethehzHDyykWJhDr3/portfolio')
    expect(res.status).toBe(502)
    expect(calls.length).toBe(1)
  })

  it('answers 502 when CoinGecko sends an unexpected shape', async () => {
    fakeCoinGecko(() => ({ status: 200, body: { data: { attributes: {} } } }))
    const res = await get('/v1/wallets/FfztZq1outrYfyYbKw5P4LGo4xUc4XYEdf7o91UdS7qu/portfolio')
    expect(res.status).toBe(502)
  })

  it('serves older cached data, marked as cache with its real age, when CoinGecko fails', async () => {
    const address = 'ACTbvbNm5qTLuofNRPxFPMtHAAtdH1CtzhCZatYHy831'
    const storedAt = Date.now() - 10 * 60_000
    const rows = [
      {
        mint: 'AejoXuZM4ATs1bv2wk8iKiBUKNoBnxnnS4bzUDPxpump',
        symbol: 'CONCENTRIC',
        name: 'Concentric',
        decimals: 6,
        balance: '29275170.299041',
        balanceRaw: '29275170299041',
        priceUsd: 0.0001143932785,
        valueUsd: 3348.88270915313,
        change24hPct: 371.85,
        reserveUsd: 14191.733,
      },
    ]
    await env.DB.prepare('INSERT INTO cache (key, value, expires_at) VALUES (?1, ?2, ?3)')
      .bind(`cg:e1:${address}`, JSON.stringify({ storedAt, value: rows }), Math.floor(Date.now() / 1000) + 3600)
      .run()
    fakeCoinGecko(() => ({ status: 500 }))
    const res = await get(`/v1/wallets/${address}/portfolio`)
    expect(res.status).toBe(200)
    const body = portfolioSchema.parse(await res.json())
    expect(body.source).toBe('cache')
    expect(body.updatedAt).toBe(new Date(storedAt).toISOString())
    expect(body.holdings[0]?.grade).toBe('tight')
  })

  it('stops calling CoinGecko once 95 % of the daily credit budget is used', async () => {
    const day = utcDay(Date.now())
    const previous = await env.DB.prepare('SELECT coingecko_calls AS n FROM usage_daily WHERE day = ?1')
      .bind(day)
      .first<{ n: number }>()
    await env.DB.prepare(
      'INSERT INTO usage_daily (day, coingecko_calls) VALUES (?1, 15200) ON CONFLICT (day) DO UPDATE SET coingecko_calls = 15200',
    )
      .bind(day)
      .run()
    try {
      fakeCoinGecko(happy(small))
      const res = await get('/v1/wallets/7RCLMarQc4B59mD5P2Jhj8KUifBEaSNqLjNKRSYVf7KK/portfolio')
      expect(res.status).toBe(503)
      expect(errorEnvelopeSchema.parse(await res.json()).error.code).toBe('data_delayed')
      expect(fetchSpy).not.toHaveBeenCalled()
    } finally {
      await env.DB.prepare('UPDATE usage_daily SET coingecko_calls = ?2 WHERE day = ?1')
        .bind(day, previous?.n ?? 0)
        .run()
    }
  })

  it('counts one credit per successful CoinGecko call', async () => {
    const day = utcDay(Date.now())
    const before = await env.DB.prepare('SELECT coingecko_calls AS n FROM usage_daily WHERE day = ?1')
      .bind(day)
      .first<{ n: number }>()
    fakeCoinGecko(happy(small))
    await get('/v1/wallets/3J9Sq1nrVJQjFpWWAEFYrNnLwyGuWDr7Y3DwNjX4Fdxb/portfolio')
    const after = await env.DB.prepare('SELECT coingecko_calls AS n FROM usage_daily WHERE day = ?1')
      .bind(day)
      .first<{ n: number }>()
    expect((after?.n ?? 0) - (before?.n ?? 0)).toBe(calls.length)
  })
})
