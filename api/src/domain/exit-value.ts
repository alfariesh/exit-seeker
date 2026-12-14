import type { Confidence, Grade } from '../contract'
import { PUMP_FUN_VIRTUAL_SOL, PUMP_FUN_VIRTUAL_TOKENS } from './dex-models'
import { gradeForGap } from './grades'
import { isAlwaysLiquid, isExitAsset } from './known-mints'
import { type PoolSnapshot, sellShares, sellSideUsd } from './pools'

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

// Level-1 exit value (DATA.md §3): the sell is split over the token's largest pools in proportion to the USD each
// can pay out, and every pool is priced with the formula of its model (dex-models.ts).

/** A sell must carry at least this share for its pool's model to set the overall confidence (D-033). */
export const CONFIDENCE_MIN_SHARE = 0.1

export type Level1Input = {
  mint: string
  /** Tokens to sell, in whole-token units. */
  amount: number
  /** Paper value `V` in USD, or null when there is no price. */
  paperValueUsd: number | null
  pools: PoolSnapshot[]
}

export type Level1PoolResult = { address: string; share: number; outUsd: number }

export type Level1Result = Level0Result & {
  method: 'level1' | 'known_liquid' | 'no_liquidity' | 'unpriced'
  confidence: Confidence | null
  pools: Level1PoolResult[]
}

/** Quote units received for `x` tokens from a pool holding `b` tokens and `q` of the quote side. */
export function constantProductOut(b: number, q: number, x: number): number {
  if (x <= 0 || b < 0 || q <= 0) return 0
  return ((q * x) / (b + x)) * (1 - ASSUMED_FEE)
}

/**
 * The token side a concentrated pool behaves like at its current price. Its real balances say nothing about the
 * price (most of one side can sit in bins far from it), so the pool is treated as a constant-product pool holding
 * its quote side and an equal value of the token (D-033). Without prices the real balance is all there is.
 */
export function concentratedTokenSide(pool: PoolSnapshot): number {
  const q = pool.quoteBalance ?? 0
  if (pool.quotePriceUsd !== null && pool.tokenPriceUsd !== null && pool.tokenPriceUsd > 0) {
    return (q * pool.quotePriceUsd) / pool.tokenPriceUsd
  }
  return pool.tokenBalance ?? 0
}

/** Quote units received from one pool under its model. No pool pays out more than its real quote balance. */
export function poolOut(pool: PoolSnapshot, x: number): number {
  const b = pool.tokenBalance ?? 0
  const q = pool.quoteBalance ?? 0
  if (pool.model === 'bonding_curve') {
    return Math.min(constantProductOut(b + PUMP_FUN_VIRTUAL_TOKENS, q + PUMP_FUN_VIRTUAL_SOL, x), q)
  }
  if (pool.model === 'concentrated') return Math.min(constantProductOut(concentratedTokenSide(pool), q, x), q)
  return constantProductOut(b, q, x)
}

const CONFIDENCE_RANK: Readonly<Record<Confidence, number>> = { high: 2, medium: 1, low: 0 }

function weakest(values: Confidence[]): Confidence | null {
  let result: Confidence | null = null
  for (const v of values) if (result === null || CONFIDENCE_RANK[v] < CONFIDENCE_RANK[result]) result = v
  return result
}

/**
 * Level 1 for a position. Null when the token's exit pools lack usable numbers (the caller then falls back to
 * Level 0); a token whose pools pay out no exit asset at all, or less than the floor, has no exit. The result
 * never exceeds the paper value: pools quoted above the reference price do not create a negative gap (D-033).
 */
export function computeLevel1(input: Level1Input): Level1Result | null {
  const { mint, amount, paperValueUsd, pools } = input
  if (paperValueUsd === null) {
    return {
      grade: 'unpriced',
      reason: 'unpriced',
      exitValueUsd: null,
      gapPct: null,
      method: 'unpriced',
      confidence: null,
      pools: [],
    }
  }
  if (isAlwaysLiquid(mint)) {
    return {
      ...computeLevel0({ mint, paperValueUsd, reserveUsd: null }),
      method: 'known_liquid',
      confidence: 'high',
      pools: [],
    }
  }

  // Pools exist, but none pays out SOL or a stablecoin: no way out at this level (D-033).
  const exitPools = pools.filter((p) => isExitAsset(p.quoteMint))
  const shares = sellShares(pools)
  // Exit pools without usable numbers: fall back to Level 0. Pools known to pay out nothing (liquidity pulled)
  // are not unknown: they are the "no exit" case below.
  const paysNothing = (p: PoolSnapshot) => p.quoteBalance === 0 || sellSideUsd(p) === 0
  if (exitPools.length > 0 && shares.size === 0 && !exitPools.every(paysNothing)) return null
  const usable = pools.filter((p) => shares.has(p.address))
  const sellSideTotal = usable.reduce((sum, p) => sum + (sellSideUsd(p) ?? 0), 0)
  if (sellSideTotal < MIN_RESERVE_USD) {
    return {
      grade: 'no_exit',
      reason: 'no_liquidity',
      exitValueUsd: 0,
      gapPct: paperValueUsd > 0 ? 100 : null,
      method: 'no_liquidity',
      confidence: weakest(usable.map((p) => p.confidence)) ?? 'low',
      pools: usable.map((p) => ({ address: p.address, share: shares.get(p.address) ?? 0, outUsd: 0 })),
    }
  }

  const results: Level1PoolResult[] = usable.map((p) => {
    const share = shares.get(p.address) ?? 0
    const outUsd = poolOut(p, amount * share) * (p.quotePriceUsd ?? 0)
    return { address: p.address, share, outUsd }
  })
  const raw = results.reduce((sum, r) => sum + r.outUsd, 0)
  const exitValueUsd = Math.max(0, Math.min(raw, paperValueUsd))
  const gapPct = gapPercent(paperValueUsd, exitValueUsd)
  const confidence = weakest(
    usable.filter((p) => (shares.get(p.address) ?? 0) >= CONFIDENCE_MIN_SHARE).map((p) => p.confidence),
  )
  return {
    grade: gapPct === null ? 'liquid' : gradeForGap(gapPct),
    reason: 'formula',
    exitValueUsd,
    gapPct,
    method: 'level1',
    confidence,
    pools: results,
  }
}
