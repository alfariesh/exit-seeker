import type { TokenPnl } from '../contract'
import { roundPctOrNull, roundUsdOrNull } from './money'

// The wallet's profit and loss on one token (E2). CoinGecko often has no record (DATA.md §2, E2 quirk), so every
// field may be unknown and a missing record is simply "no PnL block".

/** One row of E2 `token_stats`, numbers parsed. */
export type PnlStat = {
  mint: string
  realizedUsd: number | null
  unrealizedUsd: number | null
  averageBuyPriceUsd: number | null
  buyCount: number | null
  sellCount: number | null
}

/** `heldAmount` is the wallet's current balance in whole tokens, used for the cost of what is still held. */
export function buildPnl(stat: PnlStat | null, heldAmount: number | null): TokenPnl | null {
  if (!stat) return null
  const costBasis =
    stat.averageBuyPriceUsd !== null && heldAmount !== null && heldAmount > 0
      ? stat.averageBuyPriceUsd * heldAmount
      : null
  const unrealizedPct =
    stat.unrealizedUsd !== null && costBasis !== null && costBasis > 0 ? (stat.unrealizedUsd / costBasis) * 100 : null
  return {
    realizedUsd: roundUsdOrNull(stat.realizedUsd),
    unrealizedUsd: roundUsdOrNull(stat.unrealizedUsd),
    unrealizedPct: roundPctOrNull(unrealizedPct),
    costBasisUsd: roundUsdOrNull(costBasis),
    averageBuyPriceUsd: roundUsdOrNull(stat.averageBuyPriceUsd),
    buyCount: stat.buyCount,
    sellCount: stat.sellCount,
  }
}
