import { describe, expect, it } from 'vitest'

import type { Grade, Holding, Portfolio } from '@/lib/api/contract'
import { summaryFromPortfolio, walletLabel, widgetSummarySchema, worstHolding } from './widget-summary'

function holding(symbol: string, grade: Grade, gapPct: number | null, paperValueUsd: number | null = 100): Holding {
  return {
    mint: `${symbol}-mint`,
    symbol,
    name: symbol,
    iconUrl: null,
    decimals: 6,
    balance: '1',
    priceUsd: 1,
    paperValueUsd,
    exitValueUsd: paperValueUsd,
    gapPct,
    gapUsd: null,
    grade,
    change24hPct: null,
  }
}

function portfolio(holdings: Holding[]): Portfolio {
  return {
    address: 'Wa11et1111111111111111111111111111111111111',
    paperTotalUsd: 4184,
    exitTotalUsd: 3034,
    gapPct: 27.5,
    gapUsd: 1150,
    holdings,
    dustHiddenCount: 0,
    updatedAt: '2026-12-14T02:05:00.000Z',
    source: 'live',
  }
}

describe('worstHolding', () => {
  it('picks the worst grade first', () => {
    const worst = worstHolding([
      holding('SOL', 'liquid', 0.1),
      holding('TAIL', 'trapped', 34),
      holding('GONE', 'no_exit', 100),
      holding('WIF', 'tight', 12),
    ])
    expect(worst?.symbol).toBe('GONE')
  })

  it('breaks a tie of grades by the wider gap, then by the larger position', () => {
    expect(worstHolding([holding('A', 'trapped', 22), holding('B', 'trapped', 61)])?.symbol).toBe('B')
    expect(worstHolding([holding('A', 'tight', 9, 50), holding('B', 'tight', 9, 900)])?.symbol).toBe('B')
  })

  it('never picks an unpriced holding, which has no grade', () => {
    expect(worstHolding([holding('SPAM', 'unpriced', null, null), holding('SOL', 'liquid', 0.2)])?.symbol).toBe('SOL')
    expect(worstHolding([holding('SPAM', 'unpriced', null, null)])).toBeNull()
    expect(worstHolding([])).toBeNull()
  })
})

describe('summaryFromPortfolio', () => {
  const mode = {
    kind: 'sample',
    address: 'Wa11et1111111111111111111111111111111111111',
    label: 'Sample wallet A',
  } as const

  it('copies the backend totals unchanged and names the wallet', () => {
    const summary = summaryFromPortfolio(
      portfolio([holding('SOL', 'liquid', 0.1), holding('TAIL', 'trapped', 34)]),
      mode,
    )
    expect(summary).toMatchObject({
      walletLabel: 'Sample wallet A',
      paperTotalUsd: 4184,
      exitTotalUsd: 3034,
      gapPct: 27.5,
      gapUsd: 1150,
      holdingsCount: 2,
      updatedAt: '2026-12-14T02:05:00.000Z',
    })
    expect(summary.worst).toMatchObject({ symbol: 'TAIL', grade: 'trapped', mint: 'TAIL-mint' })
  })

  it('survives a round trip through storage', () => {
    const summary = summaryFromPortfolio(portfolio([]), mode)
    expect(summary.worst).toBeNull()
    expect(widgetSummarySchema.parse(JSON.parse(JSON.stringify(summary)))).toEqual(summary)
  })

  it('labels a signed-in or watched wallet by its short address', () => {
    expect(walletLabel({ kind: 'owner', address: 'DVLtAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWVuy' })).toBe('DVLt…WVuy')
    expect(walletLabel({ kind: 'watch', address: 'DVLtAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWVuy' })).toBe('DVLt…WVuy')
  })
})
