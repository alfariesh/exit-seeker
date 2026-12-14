import type { Holding, Portfolio } from '../contract'
import { computeLevel0 } from './exit-value'
import { SKR_MINT } from './known-mints'
import { roundPctOrNull, roundUsd, roundUsdOrNull } from './money'
import { rawToDecimalString } from './token-amount'

// Builds the portfolio response (DATA.md §6) from a wallet's balance rows. Pure: the route fetches, this decides.

/** Priced holdings worth less than this on paper are dust (PRODUCT.md §6.2). */
export const DUST_USD = 1

/** One holding as CoinGecko's wallet balances (E1) report it, numbers already parsed. */
export type WalletBalanceRow = {
  mint: string
  symbol: string | null
  name: string | null
  decimals: number
  /** Full-precision decimal string; null when CoinGecko could not resolve the token. */
  balance: string | null
  /** Integer string, always present. */
  balanceRaw: string
  priceUsd: number | null
  valueUsd: number | null
  change24hPct: number | null
  /** Token-side liquidity in USD across all the token's pools. */
  reserveUsd: number | null
}

export type PortfolioInput = {
  address: string
  rows: WalletBalanceRow[]
  /** Icon URLs by mint, from token metadata; a missing mint means "no icon known". */
  icons: ReadonlyMap<string, string | null>
  includeDust: boolean
  updatedAt: string
  source: Portfolio['source']
}

/** Unnamed tokens (spam, unresolved mints) are shown by a shortened mint instead of an empty label. */
export function shortMint(mint: string): string {
  return `${mint.slice(0, 4)}…${mint.slice(-4)}`
}

/** Mints whose icons the response will show: the visible priced holdings, largest first. */
export function iconMintsFor(rows: WalletBalanceRow[], includeDust: boolean): string[] {
  return rows
    .filter((r) => r.priceUsd !== null && r.valueUsd !== null && (includeDust || r.valueUsd >= DUST_USD))
    .map((r) => r.mint)
}

type Computed = { holding: Holding; paper: number | null; exit: number | null; isDust: boolean }

function computeHolding(row: WalletBalanceRow, icons: ReadonlyMap<string, string | null>): Computed {
  const paper = row.priceUsd === null ? null : row.valueUsd
  const level0 = computeLevel0({ mint: row.mint, paperValueUsd: paper, reserveUsd: row.reserveUsd })
  const exit = level0.exitValueUsd
  const balance = row.balance ?? rawToDecimalString(row.balanceRaw, row.decimals) ?? '0'
  const label = shortMint(row.mint)

  const holding: Holding = {
    mint: row.mint,
    symbol: row.symbol?.trim() || label,
    name: row.name?.trim() || label,
    iconUrl: icons.get(row.mint) ?? null,
    decimals: row.decimals,
    balance,
    priceUsd: row.priceUsd === null ? null : roundUsd(row.priceUsd),
    paperValueUsd: roundUsdOrNull(paper),
    exitValueUsd: roundUsdOrNull(exit),
    gapPct: roundPctOrNull(level0.gapPct),
    gapUsd: paper === null || exit === null ? null : roundUsd(paper - exit),
    grade: level0.grade,
    change24hPct: roundPctOrNull(row.change24hPct),
  }
  return { holding, paper, exit, isDust: paper !== null && paper < DUST_USD }
}

export function buildPortfolio(input: PortfolioInput): Portfolio {
  const computed = input.rows.map((row) => computeHolding(row, input.icons))

  // Totals cover every priced holding, shown or hidden, so the dust switch never changes the two numbers.
  let paperTotal = 0
  let exitTotal = 0
  for (const { paper, exit } of computed) {
    if (paper === null || exit === null) continue
    paperTotal += paper
    exitTotal += exit
  }

  const priced = computed.filter((c) => c.paper !== null).sort((a, b) => (b.paper as number) - (a.paper as number)) // filtered to non-null just above
  const unpriced = computed.filter((c) => c.paper === null)
  const visiblePriced = input.includeDust ? priced : priced.filter((c) => !c.isDust)

  const gapPct = paperTotal > 0 ? ((paperTotal - exitTotal) / paperTotal) * 100 : null
  return {
    address: input.address,
    paperTotalUsd: roundUsd(paperTotal),
    exitTotalUsd: roundUsd(exitTotal),
    gapPct: roundPctOrNull(gapPct),
    gapUsd: gapPct === null ? null : roundUsd(paperTotal - exitTotal),
    holdings: pinSkrFirst([...visiblePriced, ...unpriced].map((c) => c.holding)),
    dustHiddenCount: priced.length - visiblePriced.length,
    updatedAt: input.updatedAt,
    source: input.source,
  }
}

/** SKR, the Seeker's own token, leads the list when it is shown at all; the rest keep their order. */
function pinSkrFirst(holdings: Holding[]): Holding[] {
  const skr = holdings.find((h) => h.mint === SKR_MINT)
  return skr ? [skr, ...holdings.filter((h) => h !== skr)] : holdings
}
