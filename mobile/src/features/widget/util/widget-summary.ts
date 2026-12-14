import { z } from 'zod'

import { gradeSchema } from '@/lib/api/contract'
import type { Grade, Holding, Portfolio } from '@/lib/api/contract'
import { shortAddress } from '@/lib/solana-address'
import type { ViewMode } from '@/lib/view-mode'

// What the home-screen widget shows (ARCHITECTURE.md §8): the totals of the wallet on screen and its weakest
// holding, as the backend sent them. Kept in MMKV so the widget can draw with the app closed.
export const widgetSummarySchema = z.object({
  address: z.string(),
  /** Whose numbers these are: a sample wallet's label, otherwise the short address. */
  walletLabel: z.string(),
  paperTotalUsd: z.number(),
  exitTotalUsd: z.number(),
  gapPct: z.number().nullable(),
  gapUsd: z.number().nullable(),
  holdingsCount: z.number().int(),
  worst: z
    .object({
      mint: z.string(),
      symbol: z.string(),
      grade: gradeSchema,
      paperValueUsd: z.number().nullable(),
      exitValueUsd: z.number().nullable(),
    })
    .nullable(),
  /** The server's time for these values. */
  updatedAt: z.string(),
})
export type WidgetSummary = z.infer<typeof widgetSummarySchema>

// How hard a grade is to leave, worst first. `unpriced` is not a grade (DESIGN.md §2) and is never the weakest.
const SEVERITY: Record<Grade, number> = { no_exit: 5, trapped: 4, tight: 3, thin: 2, liquid: 1, unpriced: 0 }

/**
 * The single worst-graded holding (PRODUCT.md §6.7). Among holdings of the same grade the one with the wider gap
 * comes first, then the larger position. Values are only compared, never combined.
 */
export function worstHolding(holdings: readonly Holding[]): Holding | null {
  let worst: Holding | null = null
  for (const holding of holdings) {
    if (holding.grade === 'unpriced') continue
    if (worst === null || isWorse(holding, worst)) worst = holding
  }
  return worst
}

function isWorse(candidate: Holding, current: Holding): boolean {
  const bySeverity = SEVERITY[candidate.grade] - SEVERITY[current.grade]
  if (bySeverity !== 0) return bySeverity > 0
  const byGap = (candidate.gapPct ?? -1) - (current.gapPct ?? -1)
  if (byGap !== 0) return byGap > 0
  return (candidate.paperValueUsd ?? 0) > (current.paperValueUsd ?? 0)
}

export function walletLabel(mode: ViewMode): string {
  return mode.kind === 'sample' ? mode.label : shortAddress(mode.address)
}

export function summaryFromPortfolio(portfolio: Portfolio, mode: ViewMode): WidgetSummary {
  const worst = worstHolding(portfolio.holdings)
  return {
    address: portfolio.address,
    walletLabel: walletLabel(mode),
    paperTotalUsd: portfolio.paperTotalUsd,
    exitTotalUsd: portfolio.exitTotalUsd,
    gapPct: portfolio.gapPct,
    gapUsd: portfolio.gapUsd,
    holdingsCount: portfolio.holdings.length,
    worst: worst && {
      mint: worst.mint,
      symbol: worst.symbol,
      grade: worst.grade,
      paperValueUsd: worst.paperValueUsd,
      exitValueUsd: worst.exitValueUsd,
    },
    updatedAt: portfolio.updatedAt,
  }
}
