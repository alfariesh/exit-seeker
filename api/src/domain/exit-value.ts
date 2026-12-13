import type { Grade } from '../contract'
import { gradeForGap } from './grades'
import { isAlwaysLiquid } from './known-mints'

// Level-0 exit value (DATA.md §3): what a position would fetch if sold now, estimated from the token-side
// liquidity CoinGecko reports for the wallet's holdings, with no extra API calls. An estimate, labelled so.

/** Assumed swap fee: CoinGecko exposes no pool fee for Solana pools (DATA.md §2, E6 quirk). */
export const ASSUMED_FEE = 0.003

/** Below this token-side liquidity in USD a position is treated as having no exit at all. */
export const MIN_RESERVE_USD = 500

export type ExitReason = 'known_liquid' | 'no_liquidity' | 'formula' | 'unpriced'

export type Level0Input = {
  mint: string
  /** Paper value `V` in USD, or null when CoinGecko has no price. */
  paperValueUsd: number | null
  /** Token-side liquidity `R` in USD summed over the token's pools, or null when unknown. */
  reserveUsd: number | null
}

export type Level0Result = {
  grade: Grade
  reason: ExitReason
  /** Unrounded USD; null only for unpriced positions. */
  exitValueUsd: number | null
  /** 0..100; null when the position is unpriced or worth nothing on paper. */
  gapPct: number | null
}

/**
 * Selling `V` worth into constant-product pools that hold `R` worth of the token returns about `V·R/(R+V)`.
 * For pools at one price, splitting the sell optimally across them equals one pool with the summed reserve.
 */
export function level0ExitValue(paperValueUsd: number, reserveUsd: number): number {
  if (paperValueUsd <= 0) return 0
  return ((paperValueUsd * reserveUsd) / (reserveUsd + paperValueUsd)) * (1 - ASSUMED_FEE)
}

export function gapPercent(paperValueUsd: number, exitValueUsd: number): number | null {
  if (paperValueUsd <= 0) return null
  return ((paperValueUsd - exitValueUsd) / paperValueUsd) * 100
}

/** The special cases of DATA.md §3, applied in the documented order. */
export function computeLevel0(input: Level0Input): Level0Result {
  const { mint, paperValueUsd, reserveUsd } = input

  if (paperValueUsd === null) {
    return { grade: 'unpriced', reason: 'unpriced', exitValueUsd: null, gapPct: null }
  }
  if (isAlwaysLiquid(mint)) {
    return {
      grade: 'liquid',
      reason: 'known_liquid',
      exitValueUsd: paperValueUsd,
      gapPct: paperValueUsd > 0 ? 0 : null,
    }
  }
  if (reserveUsd === null || reserveUsd < MIN_RESERVE_USD) {
    return { grade: 'no_exit', reason: 'no_liquidity', exitValueUsd: 0, gapPct: paperValueUsd > 0 ? 100 : null }
  }

  const exitValueUsd = level0ExitValue(paperValueUsd, reserveUsd)
  const gapPct = gapPercent(paperValueUsd, exitValueUsd)
  // A zero-value position with liquidity has nothing to lose; call it liquid rather than inventing a gap.
  return { grade: gapPct === null ? 'liquid' : gradeForGap(gapPct), reason: 'formula', exitValueUsd, gapPct }
}
