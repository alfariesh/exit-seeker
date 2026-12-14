import { describe, expect, it } from 'vitest'

import { portfolioSchema } from '../src/contract'
import { SKR_MINT } from '../src/domain/known-mints'
import { buildPortfolio, iconMintsFor, shortMint, type WalletBalanceRow } from '../src/domain/portfolio'
import { toWalletBalanceRows, walletBalancesSchema } from '../src/services/coingecko'
import mixed from './fixtures/e1-wallet-mixed.json'
import small from './fixtures/e1-wallet-small.json'

const rowsOf = (fixture: unknown) => toWalletBalanceRows(walletBalancesSchema.parse(fixture))
const NO_ICONS = new Map<string, string | null>()
const base = { icons: NO_ICONS, includeDust: false, updatedAt: '2026-12-13T06:30:00.000Z', source: 'live' as const }

describe('buildPortfolio with a real mixed wallet (fixture e1-wallet-mixed)', () => {
  const rows = rowsOf(mixed)
  const portfolio = buildPortfolio({ ...base, address: 'wallet', rows })

  it('matches the API contract', () => {
    expect(portfolioSchema.parse(portfolio)).toEqual(portfolio)
  })

  it('grades each holding from its paper value and token-side liquidity', () => {
    const grades = Object.fromEntries(portfolio.holdings.map((h) => [h.symbol, h.grade]))
    expect(grades).toMatchObject({
      USDC: 'liquid', // allowlist
      SOL: 'liquid', // native SOL
      TROLL: 'thin', // $40.9k into $1.05M of liquidity
      Punch: 'tight', // $27.1k into $305k
      TripleT: 'trapped',
      Poppy: 'trapped',
    })
    const troll = portfolio.holdings.find((h) => h.symbol === 'TROLL')
    expect(troll?.gapPct).toBeCloseTo(4.04, 1)
  })

  it('keeps the gap and gap in USD consistent with paper and exit', () => {
    for (const h of portfolio.holdings) {
      if (h.paperValueUsd === null || h.exitValueUsd === null || h.gapUsd === null) continue
      expect(h.gapUsd).toBeCloseTo(h.paperValueUsd - h.exitValueUsd, 1)
      expect(h.exitValueUsd).toBeLessThanOrEqual(h.paperValueUsd)
    }
  })

  it('sorts by paper value, largest first', () => {
    const values = portfolio.holdings.map((h) => h.paperValueUsd ?? -1)
    expect(values).toEqual([...values].sort((a, b) => b - a))
  })

  it('totals every priced holding and derives the overall gap', () => {
    const paper = rows.reduce((sum, r) => sum + (r.valueUsd ?? 0), 0)
    expect(portfolio.paperTotalUsd).toBeCloseTo(paper, 1)
    expect(portfolio.exitTotalUsd).toBeLessThan(portfolio.paperTotalUsd)
    expect(portfolio.gapUsd).toBeCloseTo(portfolio.paperTotalUsd - portfolio.exitTotalUsd, 1)
    expect(portfolio.gapPct).toBeCloseTo(((portfolio.gapUsd ?? 0) / portfolio.paperTotalUsd) * 100, 1)
  })

  it('rounds money to cents at $1 and above, to 6 significant digits below', () => {
    const usdc = portfolio.holdings.find((h) => h.symbol === 'USDC')
    expect(usdc?.paperValueUsd).toBe(86_238.64)
    expect(usdc?.priceUsd).toBe(0.999631)
    expect(usdc?.balance).toBe('86270.504641')
  })
})

describe('dust', () => {
  const rows = rowsOf(small)

  it('leaves priced holdings under $1 out and counts them', () => {
    const portfolio = buildPortfolio({ ...base, address: 'w', rows })
    expect(portfolio.holdings.map((h) => h.symbol)).toEqual(['CONCENTRIC', shortMint(rows[2]?.mint ?? '')])
    expect(portfolio.dustHiddenCount).toBe(1)
  })

  it('shows them when asked, and the totals do not change', () => {
    const hidden = buildPortfolio({ ...base, address: 'w', rows })
    const shown = buildPortfolio({ ...base, address: 'w', rows, includeDust: true })
    expect(shown.holdings.map((h) => h.symbol)).toEqual(['CONCENTRIC', 'USDC', shortMint(rows[2]?.mint ?? '')])
    expect(shown.dustHiddenCount).toBe(0)
    expect(shown.paperTotalUsd).toBe(hidden.paperTotalUsd)
    expect(shown.exitTotalUsd).toBe(hidden.exitTotalUsd)
  })

  it('asks for icons only of the holdings that will be shown', () => {
    expect(iconMintsFor(rows, false)).toEqual(['AejoXuZM4ATs1bv2wk8iKiBUKNoBnxnnS4bzUDPxpump'])
    expect(iconMintsFor(rows, true)).toHaveLength(2)
  })
})

describe('unpriced and unnamed tokens', () => {
  const rows = rowsOf(small)
  const portfolio = buildPortfolio({ ...base, address: 'w', rows })
  const spam = portfolio.holdings.at(-1)

  it('go last, have no money values and are left out of the totals', () => {
    expect(spam).toMatchObject({
      grade: 'unpriced',
      priceUsd: null,
      paperValueUsd: null,
      exitValueUsd: null,
      gapPct: null,
      gapUsd: null,
      change24hPct: null,
    })
    expect(portfolio.paperTotalUsd).toBe(3_348.88)
  })

  it('are labelled by a shortened mint when CoinGecko has no name', () => {
    expect(spam?.symbol).toBe('3zDY…o6NB')
    expect(spam?.name).toBe('3zDY…o6NB')
  })
})

describe('edge cases', () => {
  const row = (over: Partial<WalletBalanceRow>): WalletBalanceRow => ({
    mint: 'AejoXuZM4ATs1bv2wk8iKiBUKNoBnxnnS4bzUDPxpump',
    symbol: 'X',
    name: 'X',
    decimals: 6,
    balance: '1',
    balanceRaw: '1000000',
    priceUsd: 2,
    valueUsd: 2,
    change24hPct: null,
    reserveUsd: 10_000,
    ...over,
  })

  it('an empty wallet has zero totals and no gap', () => {
    const p = buildPortfolio({ ...base, address: 'w', rows: [] })
    expect(p).toMatchObject({ paperTotalUsd: 0, exitTotalUsd: 0, gapPct: null, gapUsd: null, holdings: [] })
  })

  it('rebuilds the balance from the raw amount when CoinGecko sends none', () => {
    const p = buildPortfolio({ ...base, address: 'w', rows: [row({ balance: null, balanceRaw: '1234500' })] })
    expect(p.holdings[0]?.balance).toBe('1.2345')
  })

  it('treats a price without a value as unpriced', () => {
    const p = buildPortfolio({ ...base, address: 'w', rows: [row({ valueUsd: null })] })
    expect(p.holdings[0]?.grade).toBe('unpriced')
  })

  it('a no-exit holding adds its paper value but nothing to the exit total', () => {
    const p = buildPortfolio({ ...base, address: 'w', rows: [row({ valueUsd: 300, reserveUsd: 100 })] })
    expect(p).toMatchObject({ paperTotalUsd: 300, exitTotalUsd: 0, gapPct: 100, gapUsd: 300 })
    expect(p.holdings[0]).toMatchObject({ grade: 'no_exit', exitValueUsd: 0, gapPct: 100, gapUsd: 300 })
  })

  it('passes icons through by mint', () => {
    const icons = new Map([['AejoXuZM4ATs1bv2wk8iKiBUKNoBnxnnS4bzUDPxpump', 'https://example.test/x.png']])
    const p = buildPortfolio({ ...base, icons, address: 'w', rows: [row({})] })
    expect(p.holdings[0]?.iconUrl).toBe('https://example.test/x.png')
  })

  it('pins SKR first when held, even when other holdings are worth more', () => {
    const rows = [
      row({ mint: 'BIG1111111111111111111111111111111111111111', symbol: 'BIG', valueUsd: 500, priceUsd: 500 }),
      row({ mint: SKR_MINT, symbol: 'SKR', valueUsd: 20, priceUsd: 0.02 }),
      row({ mint: 'MID1111111111111111111111111111111111111111', symbol: 'MID', valueUsd: 100, priceUsd: 100 }),
    ]
    const p = buildPortfolio({ ...base, address: 'w', rows })
    expect(p.holdings.map((h) => h.symbol)).toEqual(['SKR', 'BIG', 'MID'])
  })

  it('leaves the order alone without SKR, and keeps SKR dust hidden like any dust', () => {
    const rows = [
      row({ mint: 'BIG1111111111111111111111111111111111111111', symbol: 'BIG', valueUsd: 500, priceUsd: 500 }),
      row({ mint: SKR_MINT, symbol: 'SKR', valueUsd: 0.4, priceUsd: 0.02 }),
    ]
    const p = buildPortfolio({ ...base, address: 'w', rows })
    expect(p.holdings.map((h) => h.symbol)).toEqual(['BIG'])
    expect(p.dustHiddenCount).toBe(1)
  })
})
