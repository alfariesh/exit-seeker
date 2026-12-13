import { z } from 'zod'

import { deleteCacheRow, readCacheRow, writeCacheRow } from '../db/cache'

// Two-level response cache (ARCHITECTURE.md §4.3): L1 is a small in-isolate map, L2 the D1 `cache` table shared
// by every isolate. An entry records when it was stored, so one entry can be "fresh" for a short TTL and still
// be served as a fallback for longer (when CoinGecko fails or the credit budget is spent).

const L1_MAX_ENTRIES = 500
// Plain strings only: nothing request-scoped is kept between requests.
const memory = new Map<string, { dropAt: number; json: string }>()

export type CacheHit<T> = { value: T; storedAtMs: number; ageSeconds: number }

function parseEnvelope<T>(json: string, schema: z.ZodType<T>, nowMs: number): CacheHit<T> | null {
  let raw: unknown
  try {
    raw = JSON.parse(json)
  } catch {
    return null
  }
  const parsed = z.object({ storedAt: z.number(), value: schema }).safeParse(raw)
  if (!parsed.success) return null
  return {
    value: parsed.data.value,
    storedAtMs: parsed.data.storedAt,
    ageSeconds: Math.max(0, (nowMs - parsed.data.storedAt) / 1000),
  }
}

/**
 * Returns the newest entry kept for `key`, fresh or not; the caller decides what age it accepts. A memory entry
 * younger than `freshSeconds` is returned at once; an older one is checked against D1, where another isolate
 * may have stored something newer.
 */
export async function cacheGet<T>(
  db: D1Database,
  key: string,
  schema: z.ZodType<T>,
  freshSeconds: number,
  nowMs: number,
): Promise<CacheHit<T> | null> {
  const local = memory.get(key)
  const localHit = local && local.dropAt > nowMs ? parseEnvelope(local.json, schema, nowMs) : null
  if (localHit && localHit.ageSeconds < freshSeconds) return localHit

  const json = await readCacheRow(db, key, Math.floor(nowMs / 1000))
  const sharedHit = json === null ? null : parseEnvelope(json, schema, nowMs)
  if (sharedHit && json !== null && (!localHit || sharedHit.storedAtMs > localHit.storedAtMs)) {
    remember(key, json, nowMs)
    return sharedHit
  }
  return localHit
}

/** Stores `value`, kept for `keepSeconds` in total (its freshness is judged by the reader). */
export async function cachePut(
  db: D1Database,
  key: string,
  value: unknown,
  keepSeconds: number,
  nowMs: number,
): Promise<void> {
  const json = JSON.stringify({ storedAt: nowMs, value })
  memory.set(key, { dropAt: nowMs + keepSeconds * 1000, json })
  trimMemory()
  await writeCacheRow(db, key, json, Math.floor(nowMs / 1000) + keepSeconds)
}

/**
 * Drops `key` from D1 and from this isolate's memory. Another isolate may still answer from its own memory until
 * that entry stops being fresh.
 */
export async function cacheDelete(db: D1Database, key: string): Promise<void> {
  memory.delete(key)
  await deleteCacheRow(db, key)
}

function remember(key: string, json: string, nowMs: number): void {
  // A row read from D1 lives in L1 only briefly; the D1 row stays the long-term copy.
  memory.set(key, { dropAt: nowMs + 5 * 60_000, json })
  trimMemory()
}

function trimMemory(): void {
  for (const key of memory.keys()) {
    if (memory.size <= L1_MAX_ENTRIES) break
    memory.delete(key)
  }
}
