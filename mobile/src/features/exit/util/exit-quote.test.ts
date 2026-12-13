import { describe, expect, it } from 'vitest'

import type { ExitQuote } from '@/lib/api/contract'
import {
  explorerUrl,
  isHighImpact,
  isQuoteFresh,
  quoteChanged,
  quoteSecondsLeft,
  receiveQuote,
  routeLabel,
} from './exit-quote'

function quoteFixture(overrides: Partial<ExitQuote> = {}): ExitQuote {
  return {
    requestId: 'r-1',
    mint: '7nutA3kwRriaeaMXqNgGBaKZFRFNPZ1c1P6QV9KAETCH',
    output: 'USDC',
    inAmount: '1000',
    inAmountRaw: '1000000000',
    outAmount: '0.086774',
    outAmountRaw: '86774',
    minOutAmount: '0.086',
    minOutAmountRaw: '86000',
    paperValueUsd: 0.09,
    receiveUsd: 0.0868,
    gapUsd: 0.0032,
    gapPct: 3.6,
    priceImpactPct: 3.85,
    slippageBps: 50,
    fees: {
      aggregatorBps: 10,
      aggregatorUsd: 0.0001,
      networkSol: '0.000006',
      networkUsd: 0.0009,
      totalUsd: 0.001,
      gasless: false,
    },
    router: 'iris',
    route: [
      { label: 'Meteora DLMM', inputMint: 'a', outputMint: 'b', percent: 100 },
      { label: 'Raydium CLMM', inputMint: 'b', outputMint: 'c', percent: 60 },
      { label: 'Meteora DLMM', inputMint: 'b', outputMint: 'c', percent: 40 },
    ],
    transaction: 'AQID',
    transactionVersion: 0,
    quotedAt: '2026-12-13T10:00:00.000Z',
    expiresAt: '2026-12-13T10:00:20.000Z',
    ...overrides,
  }
}

describe('quote timing', () => {
  it('counts the lifetime from when the phone received the quote, not from the server clock', () => {
    const received = receiveQuote(quoteFixture(), 5_000)
    expect(received.lifetimeMs).toBe(20_000)
    expect(quoteSecondsLeft(received, 5_000)).toBe(20)
    expect(quoteSecondsLeft(received, 19_500)).toBe(6)
    expect(isQuoteFresh(received, 24_999)).toBe(true)
    expect(isQuoteFresh(received, 25_000)).toBe(false)
    expect(quoteSecondsLeft(received, 90_000)).toBe(0)
  })

  it('honours a sooner expiry from the aggregator and never allows more than 20 seconds', () => {
    expect(receiveQuote(quoteFixture({ expiresAt: '2026-12-13T10:00:08.000Z' }), 0).lifetimeMs).toBe(8_000)
    expect(receiveQuote(quoteFixture({ expiresAt: '2026-12-13T10:05:00.000Z' }), 0).lifetimeMs).toBe(20_000)
    expect(receiveQuote(quoteFixture({ expiresAt: 'nonsense' }), 0).lifetimeMs).toBe(0)
  })
})

describe('quote facts', () => {
  it('sees a change in what is paid out', () => {
    expect(quoteChanged(quoteFixture(), quoteFixture({ requestId: 'r-2' }))).toBe(false)
    expect(quoteChanged(quoteFixture(), quoteFixture({ outAmountRaw: '86000' }))).toBe(true)
  })

  it('warns above 15 % impact only', () => {
    expect(isHighImpact(quoteFixture({ priceImpactPct: 15 }))).toBe(false)
    expect(isHighImpact(quoteFixture({ priceImpactPct: 15.1 }))).toBe(true)
    expect(isHighImpact(quoteFixture({ priceImpactPct: null }))).toBe(false)
  })

  it('names each venue once, in route order', () => {
    expect(routeLabel(quoteFixture())).toBe('Meteora DLMM → Raydium CLMM')
    expect(routeLabel(quoteFixture({ route: [] }))).toBeNull()
  })

  it('links to the public explorer', () => {
    expect(explorerUrl('5abc')).toBe('https://explorer.solana.com/tx/5abc')
  })
})
