// Change of a token's sell-side liquidity against our own stored pool samples (DATA.md §4 `liquidity`). Samples
// exist only for pools the poller watches (4.3) and are written when a value changes, so the value at a past
// moment is the newest sample taken at or before it ("carry forward").

export type LiquiditySample = { ts: number; quoteUsd: number }

/**
 * Percent change of the summed sell-side USD of the pools that have history, `ageSeconds` ago until now. Null
 * when no pool has a sample that old, or the old sum is zero.
 */
export function liquidityChangePct(
  nowUsdByPool: ReadonlyMap<string, number>,
  historyByPool: ReadonlyMap<string, LiquiditySample[]>,
  nowSeconds: number,
  ageSeconds: number,
): number | null {
  const target = nowSeconds - ageSeconds
  let then = 0
  let now = 0
  let pools = 0
  for (const [address, samples] of historyByPool) {
    const current = nowUsdByPool.get(address)
    if (current === undefined) continue
    let past: LiquiditySample | null = null
    for (const s of samples) if (s.ts <= target && (past === null || s.ts > past.ts)) past = s
    if (past === null) continue
    then += past.quoteUsd
    now += current
    pools++
  }
  if (pools === 0 || then <= 0) return null
  return ((now - then) / then) * 100
}
