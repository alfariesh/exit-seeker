// Small key-value facts the service keeps about itself, stored in the `cache` table.
const POLLER_LAST_RUN_KEY = 'meta:poller_last_run_at'
/** Meta rows must outlive the hourly sweep of expired cache rows. */
const META_KEEP_SECONDS = 10 * 365 * 24 * 60 * 60

/** The read of the last run time, for callers that put it into their own batch. */
export function pollerLastRunQuery(db: D1Database): D1PreparedStatement {
  return db.prepare('SELECT value FROM cache WHERE key = ?1').bind(POLLER_LAST_RUN_KEY)
}

export function parsePollerLastRun(row: { value: string } | undefined | null): number | null {
  if (!row) return null
  const seconds = Number(row.value)
  return Number.isFinite(seconds) ? seconds : null
}

export async function getPollerLastRunAt(db: D1Database): Promise<number | null> {
  return parsePollerLastRun(await pollerLastRunQuery(db).first<{ value: string }>())
}

/** The statement that records a finished poller run; the poller sends it in its write batch. */
export function pollerLastRunStatement(db: D1Database, nowSec: number): D1PreparedStatement {
  return db
    .prepare('INSERT OR REPLACE INTO cache (key, value, expires_at) VALUES (?1, ?2, ?3)')
    .bind(POLLER_LAST_RUN_KEY, String(nowSec), nowSec + META_KEEP_SECONDS)
}
