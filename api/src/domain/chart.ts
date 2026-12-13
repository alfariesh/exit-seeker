import type { ChartPoint, ChartRange } from '../contract'
import { roundUsd } from './money'

// Price chart (E8, token OHLCV in USD). 15-minute candles for a day and hourly candles for a week keep both
// charts under 200 points, enough for a phone-wide line.

export const CHART_QUERIES: Readonly<
  Record<ChartRange, { timeframe: 'minute' | 'hour'; aggregate: number; limit: number }>
> = {
  '24h': { timeframe: 'minute', aggregate: 15, limit: 96 },
  '7d': { timeframe: 'hour', aggregate: 1, limit: 168 },
}

/** E8 rows are `[unixSeconds, open, high, low, close, volume]`, newest first; points go oldest first. */
export function toChartPoints(rows: readonly (readonly number[])[]): ChartPoint[] {
  const points: ChartPoint[] = []
  for (const row of rows) {
    const ts = row[0]
    const close = row[4]
    if (ts === undefined || close === undefined || !Number.isFinite(ts) || !Number.isFinite(close) || close <= 0) {
      continue
    }
    points.push({ t: ts * 1000, priceUsd: roundUsd(close) })
  }
  return points.sort((a, b) => a.t - b.t)
}
