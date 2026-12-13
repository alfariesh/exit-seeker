import { env, exports } from 'cloudflare:workers'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { SAMPLE_WALLETS } from '../src/config/sample-wallets'
import { portfolioSchema, sampleWalletsResponseSchema } from '../src/contract'
import { isSolanaAddress } from '../src/domain/solana-address'
import { warmSampleWallets } from '../src/services/sample-wallets'
import mixed from './fixtures/e1-wallet-mixed.json'
import tokens from './fixtures/e3-tokens-multi.json'

// CoinGecko is a fake `fetch` here: no network, no credits.

let fetchSpy: ReturnType<typeof vi.spyOn> | undefined
let e1Calls: string[] = []

function fakeCoinGecko(status = 200) {
  e1Calls = []
  fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = new URL(input instanceof Request ? input.url : String(input))
    if (url.pathname.endsWith('/balances')) e1Calls.push(url.pathname)
    if (status !== 200) return new Response(null, { status })
    const body = url.pathname.includes('/tokens/multi/') ? tokens : mixed
    return new Response(JSON.stringify(body), { status: 200 })
  })
}

const get = (path: string) => exports.default.fetch(`https://api.test${path}`)

afterEach(() => {
  fetchSpy?.mockRestore()
})

describe('sample wallet config', () => {
  it('holds two or three valid, distinct addresses with neutral labels', () => {
    expect(SAMPLE_WALLETS.length).toBeGreaterThanOrEqual(2)
    expect(SAMPLE_WALLETS.length).toBeLessThanOrEqual(3)
    expect(new Set(SAMPLE_WALLETS.map((w) => w.address)).size).toBe(SAMPLE_WALLETS.length)
    for (const wallet of SAMPLE_WALLETS) {
      expect(isSolanaAddress(wallet.address)).toBe(true)
      expect(wallet.label).toMatch(/^Sample wallet [A-Z]$/)
      expect(wallet.note.length).toBeGreaterThan(0)
    }
  })
})

describe('GET /v1/sample-wallets', () => {
  it('answers with the curated list, then warms each portfolio cache', async () => {
    fakeCoinGecko()
    const res = await get('/v1/sample-wallets')
    expect(res.status).toBe(200)
    const body = sampleWalletsResponseSchema.parse(await res.json())
    expect(body.wallets).toEqual(SAMPLE_WALLETS)

    // The warm-up runs after the response (waitUntil): one E1 call per sample wallet.
    await vi.waitFor(() => expect(e1Calls.length).toBe(SAMPLE_WALLETS.length))
    const first = SAMPLE_WALLETS[0]
    if (!first) throw new Error('no sample wallets')
    await vi.waitFor(async () => {
      const portfolio = portfolioSchema.parse(await (await get(`/v1/wallets/${first.address}/portfolio`)).json())
      expect(portfolio.source).toBe('cache')
    })
    expect(e1Calls.length).toBe(SAMPLE_WALLETS.length)
  })
})

describe('warmSampleWallets', () => {
  it('swallows upstream failures so the list still answers', async () => {
    fakeCoinGecko(503)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    await expect(
      warmSampleWallets(env, [{ address: 'Fhbh1DTUDKt6qu9zVg8Q5VgnZa1WWWbxBxG6pCoJoggA', label: 'X', note: 'x' }]),
    ).resolves.toBeUndefined()
    expect(warn).toHaveBeenCalled()
    warn.mockRestore()
  })
})
