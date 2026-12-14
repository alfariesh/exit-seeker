// Alarm rule evaluation (DATA.md §5). Pure: the poller reads pools and rules, this decides what fires.
import type { AlarmRuleType } from '../contract'
import { computeLevel0 } from './exit-value'
import { type PoolSample, sampleAt } from './pool-samples'

/** A rule that fired stays quiet this long (debounce). */
export const DEBOUNCE_SECONDS = 30 * 60
/** A `liquidity_drop` this large fires at once; a smaller one must hold on two consecutive samples. */
export const INSTANT_LIQUIDITY_DROP_PCT = 50
/** The confirming sample must come from the next run; a candidate older than this starts over. */
export const CONFIRM_MAX_GAP_SECONDS = 150

/** The pool's own price change for the rule windows, as CoinGecko reports it; null when unknown. */
export type PriceChanges = { m5: number | null; m15: number | null; h1: number | null }

export type WatchedPool = {
  address: string
  /** This minute's reading; null when the pool was missing from the answer or a value was unknown. */
  now: PoolSample | null
  /** The token's price change in this pool (only known when the token is the pool's base side). */
  priceChanges: PriceChanges
  /** Stored minute samples before this run, oldest first. */
  history: PoolSample[]
}

export type RuleState = {
  type: AlarmRuleType
  thresholdPct: number
  windowMin: number
  snoozedUntil: number | null
  lastFiredAt: number | null
  /** Run time of an unconfirmed `liquidity_drop` candidate. */
  pendingSince: number | null
  /** The owner's position size in token units; null when unknown. */
  balance: number | null
}

export type Measurement = {
  type: AlarmRuleType
  /** Size of the move in percent, positive: how far liquidity or price fell, or the exit gap reached. */
  pct: number
  /** Minutes the move took, when known. */
  minutes: number | null
}

export type Decision =
  /** Quiet for now: snoozed or within the debounce. Any candidate is forgotten. */
  | { kind: 'quiet' }
  /** Data missing or too short to judge; nothing changes. */
  | { kind: 'unknown' }
  | { kind: 'clear' }
  /** A first `liquidity_drop` candidate waiting for the next sample. */
  | { kind: 'pending'; measurement: Measurement }
  | { kind: 'fire'; measurement: Measurement }

function minutesSince(nowSec: number, ts: number): number {
  return Math.max(1, Math.round((nowSec - ts) / 60))
}

/**
 * When the fall began: samples are written only on change, so the peak value held until the next stored sample
 * of any pool, or, with none, until the previous run of the poller (when nothing had changed yet).
 */
function fallStart(pools: readonly WatchedPool[], peakTs: number, nowSec: number, lastRunAt: number | null): number {
  let next: number | null = null
  for (const p of pools) for (const s of p.history) if (s.ts > peakTs && (next === null || s.ts < next)) next = s.ts
  const previousRun = lastRunAt !== null && lastRunAt < nowSec ? lastRunAt : nowSec - 60
  return Math.max(peakTs, Math.min(next ?? previousRun, nowSec))
}

/** All watched pools have a reading this minute; one unknown pool makes the token unknown. */
function allKnown(pools: readonly WatchedPool[]): pools is (WatchedPool & { now: PoolSample })[] {
  return pools.length > 0 && pools.every((p) => p.now !== null)
}

/** Payout-asset price of a pool: now when it holds any, else the newest stored sample that did. */
function quotePrice(pool: WatchedPool & { now: PoolSample }): number | null {
  if (pool.now.quoteBalance > 0) return pool.now.quoteUsd / pool.now.quoteBalance
  for (let i = pool.history.length - 1; i >= 0; i--) {
    const s = pool.history[i]
    if (s && s.quoteBalance > 0) return s.quoteUsd / s.quoteBalance
  }
  return null
}

/**
 * Fall of the sell-side liquidity: now against the highest point inside the window. Past amounts are counted in
 * payout-asset units valued at today's price, so a falling SOL price alone moves nothing (DATA.md §5). Null
 * when a pool is unknown or there is no stored sample to compare with. `notBefore` cuts the window short.
 */
export function liquidityDrop(
  pools: readonly WatchedPool[],
  nowSec: number,
  windowMin: number,
  notBefore = 0,
): { pct: number; sinceTs: number } | null {
  if (!allKnown(pools)) return null
  const start = Math.max(nowSec - windowMin * 60, notBefore)
  const priced = pools.map((p) => ({ pool: p, price: quotePrice(p) }))
  // Times at which the summed value may change: the window's start and every stored sample inside the window.
  const times = new Set<number>([start])
  for (const p of pools) for (const s of p.history) if (s.ts > start && s.ts < nowSec) times.add(s.ts)

  let maxValue = 0
  let maxTs = start
  let anyPast = false
  for (const t of [...times].sort((a, b) => a - b)) {
    let sum = 0
    let counted = 0
    for (const { pool, price } of priced) {
      if (price === null) continue
      const s = sampleAt(pool.history, t)
      if (!s) continue
      sum += s.quoteBalance * price
      counted++
    }
    if (counted === 0) continue
    anyPast = true
    if (sum > maxValue) {
      maxValue = sum
      maxTs = t
    }
  }
  if (!anyPast || maxValue <= 0) return null
  let nowValue = 0
  for (const { pool, price } of priced) if (price !== null) nowValue += pool.now.quoteBalance * price
  return { pct: Math.max(0, ((maxValue - nowValue) / maxValue) * 100), sinceTs: maxTs }
}

/** The pool whose price stands for the token: the one a seller would mostly sell into (largest sell side now). */
function primaryPool(pools: readonly WatchedPool[]): (WatchedPool & { now: PoolSample }) | null {
  let best: (WatchedPool & { now: PoolSample }) | null = null
  for (const p of pools) {
    if (p.now === null) continue
    if (best === null || p.now.quoteUsd > best.now.quoteUsd) best = p as WatchedPool & { now: PoolSample }
  }
  return best
}

function poolChangeFor(windowMin: number, changes: PriceChanges): number | null {
  if (windowMin <= 5) return changes.m5
  if (windowMin <= 15) return changes.m15
  return changes.h1
}

/**
 * Fall of the token's price: now against the highest stored price inside the window. While the stored samples do
 * not reach back to the window's start, the pool's own reported change over that window is used instead.
 */
export function priceDrop(
  pools: readonly WatchedPool[],
  nowSec: number,
  windowMin: number,
  notBefore = 0,
): { pct: number; sinceTs: number | null } | null {
  const pool = primaryPool(pools)
  if (!pool || pool.now.priceUsd <= 0) return null
  const start = Math.max(nowSec - windowMin * 60, notBefore)
  const anchor = sampleAt(pool.history, start)
  if (anchor) {
    let max = anchor.priceUsd
    let maxTs = start
    for (const s of pool.history) {
      if (s.ts > start && s.ts < nowSec && s.priceUsd > max) {
        max = s.priceUsd
        maxTs = s.ts
      }
    }
    if (max <= 0) return null
    return { pct: Math.max(0, ((max - pool.now.priceUsd) / max) * 100), sinceTs: maxTs }
  }
  const change = poolChangeFor(windowMin, pool.priceChanges)
  if (change === null || !Number.isFinite(change)) return null
  return { pct: Math.max(0, -change), sinceTs: null }
}

/** Level-0 gap for the position from the watched pools' token side and the primary pool's price. */
function gapFor(mint: string, balance: number, priceUsd: number, tokenSideUsd: number): number | null {
  return computeLevel0({ mint, paperValueUsd: balance * priceUsd, reserveUsd: tokenSideUsd }).gapPct
}

/**
 * The position's exit gap now and at the previous stored state. Null when the position, a pool or the previous
 * state is unknown.
 */
export function exitGapChange(
  mint: string,
  pools: readonly WatchedPool[],
  balance: number | null,
): { now: number; before: number } | null {
  if (balance === null || !(balance > 0) || !allKnown(pools)) return null
  const primary = primaryPool(pools)
  if (!primary) return null
  const before = pools.map((p) => p.history.at(-1))
  if (before.some((s) => s === undefined)) return null
  const primaryBefore = primary.history.at(-1)
  if (!primaryBefore) return null
  const reserveNow = pools.reduce((sum, p) => sum + p.now.tokenSideUsd, 0)
  const reserveBefore = before.reduce((sum, s) => sum + (s?.tokenSideUsd ?? 0), 0)
  const now = gapFor(mint, balance, primary.now.priceUsd, reserveNow)
  const prev = gapFor(mint, balance, primaryBefore.priceUsd, reserveBefore)
  if (now === null || prev === null) return null
  return { now, before: prev }
}

/**
 * One rule against this minute's readings. `lastRunAt` is the poller's previous run, used to tell how long a fall
 * took; without it the runs are taken to be a minute apart.
 */
export function evaluateRule(
  mint: string,
  rule: RuleState,
  pools: readonly WatchedPool[],
  nowSec: number,
  lastRunAt: number | null = null,
): Decision {
  if (rule.snoozedUntil !== null && rule.snoozedUntil > nowSec) return { kind: 'quiet' }
  if (rule.lastFiredAt !== null && nowSec - rule.lastFiredAt < DEBOUNCE_SECONDS) return { kind: 'quiet' }

  // A fall that already rang is not news: after a firing the window looks only at what came later. Without this
  // a 60-minute window still holds the old peak when the 30-minute debounce ends, and the same fall rings twice.
  const notBefore = rule.lastFiredAt ?? 0

  if (rule.type === 'liquidity_drop') {
    const drop = liquidityDrop(pools, nowSec, rule.windowMin, notBefore)
    if (!drop) return { kind: 'unknown' }
    if (drop.pct < rule.thresholdPct) return { kind: 'clear' }
    const measurement: Measurement = {
      type: rule.type,
      pct: drop.pct,
      minutes: minutesSince(nowSec, fallStart(pools, drop.sinceTs, nowSec, lastRunAt)),
    }
    const confirmed =
      drop.pct >= INSTANT_LIQUIDITY_DROP_PCT ||
      (rule.pendingSince !== null &&
        rule.pendingSince < nowSec &&
        nowSec - rule.pendingSince <= CONFIRM_MAX_GAP_SECONDS)
    return confirmed ? { kind: 'fire', measurement } : { kind: 'pending', measurement }
  }

  if (rule.type === 'price_drop') {
    const drop = priceDrop(pools, nowSec, rule.windowMin, notBefore)
    if (!drop) return { kind: 'unknown' }
    if (drop.pct < rule.thresholdPct) return { kind: 'clear' }
    const minutes =
      drop.sinceTs === null ? rule.windowMin : minutesSince(nowSec, fallStart(pools, drop.sinceTs, nowSec, lastRunAt))
    return { kind: 'fire', measurement: { type: rule.type, pct: drop.pct, minutes } }
  }

  const gap = exitGapChange(mint, pools, rule.balance)
  if (!gap) return { kind: 'unknown' }
  // Fires when the gap crosses the threshold upward, not while it stays above it.
  if (gap.now >= rule.thresholdPct && gap.before < rule.thresholdPct) {
    return { kind: 'fire', measurement: { type: rule.type, pct: gap.now, minutes: null } }
  }
  return { kind: 'clear' }
}

/** Paper and exit value of the position at this minute's readings, unrounded; nulls when unknown. */
export function positionValues(
  mint: string,
  pools: readonly WatchedPool[],
  balance: number | null,
): { paperValueUsd: number | null; exitValueUsd: number | null } {
  const primary = primaryPool(pools)
  if (balance === null || !Number.isFinite(balance) || balance < 0 || !primary || !allKnown(pools)) {
    return { paperValueUsd: null, exitValueUsd: null }
  }
  const paperValueUsd = balance * primary.now.priceUsd
  const reserveUsd = pools.reduce((sum, p) => sum + p.now.tokenSideUsd, 0)
  const level0 = computeLevel0({ mint, paperValueUsd, reserveUsd })
  return { paperValueUsd, exitValueUsd: level0.exitValueUsd }
}
