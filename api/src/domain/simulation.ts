// A synthetic pool reading for the admin simulation (ROADMAP 4.3, DATA.md §6 `POST /admin/simulate`). Pure. Events
// it causes are always labelled "simulated".
import type { SimulationKind } from '../contract'
import type { PoolSample } from './pool-samples'

/**
 * The pool's latest stored sample changed as if, now:
 * - `drain`: liquidity was withdrawn — both sides shrink by `dropPct`, the price stays;
 * - `dump`: the token was sold into the pool until its price fell by `dropPct` — in a constant-product pool the
 *   payout side and the token side's USD both shrink by the square root of the price factor.
 */
export function simulatedSample(last: PoolSample, kind: SimulationKind, dropPct: number, ts: number): PoolSample {
  const factor = 1 - dropPct / 100
  if (kind === 'drain') {
    return {
      ts,
      quoteBalance: last.quoteBalance * factor,
      quoteUsd: last.quoteUsd * factor,
      priceUsd: last.priceUsd,
      tokenSideUsd: last.tokenSideUsd * factor,
    }
  }
  const side = Math.sqrt(factor)
  return {
    ts,
    quoteBalance: last.quoteBalance * side,
    quoteUsd: last.quoteUsd * side,
    priceUsd: last.priceUsd * factor,
    tokenSideUsd: last.tokenSideUsd * side,
  }
}
