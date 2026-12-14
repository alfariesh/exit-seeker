// Pool samples the poller stores (DATA.md §5, ARCHITECTURE.md §4.2 `pool_state`). Pure. A sample is kept as the tuple
// `[ts, quoteBalance, quoteUsd, priceUsd, tokenSideUsd]`, always seen from the watched token's side: `quote*` is
// the side a seller receives, `priceUsd` the token's price in that pool, `tokenSideUsd` the token side in USD.
import { type PoolSnapshot, sellSideUsd } from './pools'

export type PoolSample = {
  ts: number
  /** Units of the payout asset (SOL, USDC…) in the pool. */
  quoteBalance: number
  quoteUsd: number
  priceUsd: number
  tokenSideUsd: number
}

export type SampleTuple = [number, number, number, number, number]

/** A sample differs from the previous one when any value moved by more than this share (0.1 %). */
export const SAMPLE_CHANGE_MIN_SHARE = 0.001
/** Minute samples: the last hour, at most 60, plus the newest older one that still holds the value at its start. */
export const MINUTE_SAMPLES_SPAN_SECONDS = 60 * 60
export const MINUTE_SAMPLES_MAX = 60
/** Hourly samples: one an hour, the last 26. A sample this close to a full hour counts as due. */
export const HOURLY_SAMPLES_MAX = 26
export const HOURLY_INTERVAL_SECONDS = 60 * 60
const HOURLY_TOLERANCE_SECONDS = 30

export function toTuple(s: PoolSample): SampleTuple {
  return [s.ts, s.quoteBalance, s.quoteUsd, s.priceUsd, s.tokenSideUsd]
}

export function fromTuple(t: readonly number[]): PoolSample | null {
  const [ts, quoteBalance, quoteUsd, priceUsd, tokenSideUsd] = t
  if (
    ts === undefined ||
    quoteBalance === undefined ||
    quoteUsd === undefined ||
    priceUsd === undefined ||
    tokenSideUsd === undefined
  ) {
    return null
  }
  return { ts, quoteBalance, quoteUsd, priceUsd, tokenSideUsd }
}

/** Stored JSON to samples, oldest first. Anything unreadable is treated as no history, never as zero. */
export function parseSampleJson(json: string): PoolSample[] {
  let raw: unknown
  try {
    raw = JSON.parse(json)
  } catch {
    return []
  }
  if (!Array.isArray(raw)) return []
  const out: PoolSample[] = []
  for (const item of raw) {
    if (!Array.isArray(item) || !item.every((n) => typeof n === 'number' && Number.isFinite(n))) continue
    const s = fromTuple(item as number[])
    if (s) out.push(s)
  }
  return out.sort((a, b) => a.ts - b.ts)
}

function finite(n: number | null): n is number {
  return n !== null && Number.isFinite(n)
}

/**
 * This minute's sample of a pool, or null when CoinGecko left out a value we need: a missing value is "unknown",
 * and an alarm never fires on unknown data (DATA.md §5).
 */
export function sampleFromPool(pool: PoolSnapshot, ts: number): PoolSample | null {
  const quoteUsd = sellSideUsd(pool)
  const tokenSideUsd =
    pool.tokenLiquidityUsd ??
    (pool.tokenBalance !== null && pool.tokenPriceUsd !== null ? pool.tokenBalance * pool.tokenPriceUsd : null)
  if (
    !finite(pool.quoteBalance) ||
    !finite(quoteUsd) ||
    !finite(pool.tokenPriceUsd) ||
    !finite(tokenSideUsd) ||
    pool.quoteBalance < 0 ||
    quoteUsd < 0 ||
    pool.tokenPriceUsd < 0 ||
    tokenSideUsd < 0
  ) {
    return null
  }
  return { ts, quoteBalance: pool.quoteBalance, quoteUsd, priceUsd: pool.tokenPriceUsd, tokenSideUsd }
}

function moved(before: number, after: number): boolean {
  if (before === after) return false
  if (before === 0) return true
  return Math.abs(after - before) / Math.abs(before) > SAMPLE_CHANGE_MIN_SHARE
}

/** True when `next` differs from `last` by more than 0.1 % in any value (the change-only write rule). */
export function sampleChanged(last: PoolSample | undefined, next: PoolSample): boolean {
  if (!last) return true
  return (
    moved(last.quoteBalance, next.quoteBalance) ||
    moved(last.quoteUsd, next.quoteUsd) ||
    moved(last.priceUsd, next.priceUsd) ||
    moved(last.tokenSideUsd, next.tokenSideUsd)
  )
}

/** Drops minute samples past the span and the count, keeping one older sample as the value at the span's start. */
export function pruneMinuteSamples(samples: PoolSample[], nowSec: number): PoolSample[] {
  const start = nowSec - MINUTE_SAMPLES_SPAN_SECONDS
  let anchor = -1
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i]
    if (s && s.ts <= start) anchor = i
  }
  // The anchor comes on top of the count: a pool that changed every minute must not lose its window start.
  const inWindow = samples.slice(anchor + 1).slice(-MINUTE_SAMPLES_MAX)
  const anchorSample = anchor >= 0 ? samples[anchor] : undefined
  return anchorSample ? [anchorSample, ...inWindow] : inWindow
}

export type PoolSeries = { minute: PoolSample[]; hourly: PoolSample[] }

/**
 * Adds this minute's sample: to the minute series only when it changed (carry forward otherwise), to the hourly
 * series once an hour. `changed` says whether the row needs writing at all.
 */
export function appendSample(series: PoolSeries, sample: PoolSample): PoolSeries & { changed: boolean } {
  const minuteChanged = sampleChanged(series.minute.at(-1), sample)
  const lastHourly = series.hourly.at(-1)
  const hourlyDue = !lastHourly || sample.ts - lastHourly.ts >= HOURLY_INTERVAL_SECONDS - HOURLY_TOLERANCE_SECONDS
  if (!minuteChanged && !hourlyDue) return { ...series, changed: false }
  const minute = pruneMinuteSamples(minuteChanged ? [...series.minute, sample] : series.minute, sample.ts)
  const hourly = hourlyDue ? [...series.hourly, sample].slice(-HOURLY_SAMPLES_MAX) : series.hourly
  return { minute, hourly, changed: true }
}

/** The newest sample at or before `ts` (values are carried forward between writes). */
export function sampleAt(samples: readonly PoolSample[], ts: number): PoolSample | null {
  let found: PoolSample | null = null
  for (const s of samples) if (s.ts <= ts && (found === null || s.ts > found.ts)) found = s
  return found
}
