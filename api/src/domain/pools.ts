import type { Confidence, PoolModel } from '../contract'
import { MODEL_CONFIDENCE, modelForPool } from './dex-models'
import { isExitAsset } from './known-mints'

// Pools seen from the side of the token being sold (DATA.md §3 "Which side is which"). CoinGecko's base and quote
// sides do not follow our token: it can be either one, so every pool is turned around when needed.

/** A pool as CoinGecko reports it (E5 + E6), numbers already parsed; null means "not reported". */
export type RawPool = {
  address: string
  name: string
  dexId: string
  dexName: string
  /** CoinGecko token ids, `solana_<mint>`. */
  baseTokenId: string
  quoteTokenId: string
  baseBalance: number | null
  quoteBalance: number | null
  baseLiquidityUsd: number | null
  quoteLiquidityUsd: number | null
  basePriceUsd: number | null
  quotePriceUsd: number | null
  reserveUsd: number | null
  volume24hUsd: number | null
  buysH1: number | null
  sellsH1: number | null
  netBuyVolumeH1Usd: number | null
  /** Price changes of the pool's base token. */
  priceChange24hPct: number | null
  priceChangeM5Pct?: number | null
  priceChangeM15Pct?: number | null
  priceChangeH1Pct?: number | null
}

/** A pool from the token's point of view: the token side `B` and the side a seller receives, `Q`. */
export type PoolSnapshot = {
  address: string
  pairLabel: string
  dexId: string
  dexName: string
  model: PoolModel
  confidence: Confidence
  tokenIsBase: boolean
  tokenBalance: number | null
  tokenLiquidityUsd: number | null
  quoteMint: string
  quoteBalance: number | null
  /** USD of the side a seller takes out ("sell side"). */
  quoteLiquidityUsd: number | null
  quotePriceUsd: number | null
  /** The token's USD price in this pool. */
  tokenPriceUsd: number | null
  reserveUsd: number | null
  volume24hUsd: number | null
  buysH1: number | null
  sellsH1: number | null
  netBuyVolumeH1Usd: number | null
  /** The token's 24 h price change in this pool; only known when the token is the base side. */
  tokenPriceChange24hPct: number | null
}

const SOLANA_ID_PREFIX = 'solana_'

export function mintFromTokenId(id: string): string {
  return id.startsWith(SOLANA_ID_PREFIX) ? id.slice(SOLANA_ID_PREFIX.length) : id
}

/** Turns a pool around so `token*` is `mint`'s side. Null when the mint is on neither side. */
export function orientPool(raw: RawPool, mint: string): PoolSnapshot | null {
  const baseMint = mintFromTokenId(raw.baseTokenId)
  const quoteMint = mintFromTokenId(raw.quoteTokenId)
  if (baseMint !== mint && quoteMint !== mint) return null
  const tokenIsBase = baseMint === mint
  const otherMint = tokenIsBase ? quoteMint : baseMint
  const model = modelForPool(raw.dexId, otherMint)
  return {
    address: raw.address,
    pairLabel: raw.name,
    dexId: raw.dexId,
    dexName: raw.dexName,
    model,
    confidence: MODEL_CONFIDENCE[model],
    tokenIsBase,
    tokenBalance: tokenIsBase ? raw.baseBalance : raw.quoteBalance,
    tokenLiquidityUsd: tokenIsBase ? raw.baseLiquidityUsd : raw.quoteLiquidityUsd,
    quoteMint: otherMint,
    quoteBalance: tokenIsBase ? raw.quoteBalance : raw.baseBalance,
    quoteLiquidityUsd: tokenIsBase ? raw.quoteLiquidityUsd : raw.baseLiquidityUsd,
    quotePriceUsd: tokenIsBase ? raw.quotePriceUsd : raw.basePriceUsd,
    tokenPriceUsd: tokenIsBase ? raw.basePriceUsd : raw.quotePriceUsd,
    reserveUsd: raw.reserveUsd,
    volume24hUsd: raw.volume24hUsd,
    // CoinGecko counts trades from the base token's side: a buy of the base is a sell of the quote.
    buysH1: tokenIsBase ? raw.buysH1 : raw.sellsH1,
    sellsH1: tokenIsBase ? raw.sellsH1 : raw.buysH1,
    netBuyVolumeH1Usd:
      tokenIsBase || raw.netBuyVolumeH1Usd === null ? raw.netBuyVolumeH1Usd : -raw.netBuyVolumeH1Usd || 0,
    tokenPriceChange24hPct: tokenIsBase ? raw.priceChange24hPct : null,
  }
}

/** The pools Level 1 works with: the largest by total reserve, at most `limit`. */
export function largestPools<T extends { reserveUsd: number | null }>(pools: T[], limit: number): T[] {
  return [...pools].sort((a, b) => (b.reserveUsd ?? -1) - (a.reserveUsd ?? -1)).slice(0, limit)
}

/** Sell-side USD of a pool, from the reported liquidity or, failing that, balance × price. */
export function sellSideUsd(pool: PoolSnapshot): number | null {
  if (pool.quoteLiquidityUsd !== null && pool.quoteLiquidityUsd >= 0) return pool.quoteLiquidityUsd
  if (pool.quoteBalance !== null && pool.quotePriceUsd !== null) return pool.quoteBalance * pool.quotePriceUsd
  return null
}

/** A pool a sell can be routed into: it pays out an exit asset, both sides hold something and it has a price. */
export function isUsable(pool: PoolSnapshot): boolean {
  const sell = sellSideUsd(pool)
  return (
    isExitAsset(pool.quoteMint) &&
    pool.tokenBalance !== null &&
    pool.tokenBalance > 0 &&
    pool.quoteBalance !== null &&
    pool.quoteBalance > 0 &&
    pool.quotePriceUsd !== null &&
    pool.quotePriceUsd > 0 &&
    sell !== null &&
    sell > 0
  )
}

/** Share (0..1) of a sell routed into each usable pool, in proportion to sell-side USD (DATA.md §3). */
export function sellShares(pools: PoolSnapshot[]): Map<string, number> {
  const usable = pools.filter(isUsable)
  const total = usable.reduce((sum, p) => sum + (sellSideUsd(p) ?? 0), 0)
  const shares = new Map<string, number>()
  if (total <= 0) return shares
  for (const p of usable) shares.set(p.address, (sellSideUsd(p) ?? 0) / total)
  return shares
}
