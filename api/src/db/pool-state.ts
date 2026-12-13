import { z } from 'zod'

import type { LiquiditySample } from '../domain/liquidity-change'

// Stored pool samples (pool_state, ARCHITECTURE.md §4.2), written by the poller (4.3). Each sample is
// `[ts, quoteBalance, quoteUsd, priceUsd, tokenSideUsd]`; only the time and the sell-side USD are read here.

const sampleSchema = z.array(z.tuple([z.number(), z.number(), z.number(), z.number(), z.number()]).rest(z.number()))

function parseSamples(json: string): LiquiditySample[] {
  let raw: unknown
  try {
    raw = JSON.parse(json)
  } catch {
    return []
  }
  const parsed = sampleSchema.safeParse(raw)
  if (!parsed.success) return []
  return parsed.data.map((s) => ({ ts: s[0], quoteUsd: s[2] }))
}

/** Minute and hourly samples together, by pool address, for the pools that have any. One query. */
export async function readPoolHistory(db: D1Database, pools: string[]): Promise<Map<string, LiquiditySample[]>> {
  const result = new Map<string, LiquiditySample[]>()
  if (pools.length === 0) return result
  const { results } = await db
    .prepare(
      'SELECT pool_address, minute_json, hourly_json FROM pool_state ' +
        'WHERE pool_address IN (SELECT value FROM json_each(?1))',
    )
    .bind(JSON.stringify(pools))
    .all<{ pool_address: string; minute_json: string; hourly_json: string }>()
  for (const row of results) {
    const samples = [...parseSamples(row.hourly_json), ...parseSamples(row.minute_json)]
    if (samples.length > 0) result.set(row.pool_address, samples)
  }
  return result
}
