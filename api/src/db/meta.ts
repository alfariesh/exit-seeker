// Small key-value facts the service keeps about itself, stored in the `cache` table.
const POLLER_LAST_RUN_KEY = 'meta:poller_last_run_at'

export async function getPollerLastRunAt(db: D1Database): Promise<number | null> {
  const row = await db
    .prepare('SELECT value FROM cache WHERE key = ?1')
    .bind(POLLER_LAST_RUN_KEY)
    .first<{ value: string }>()
  if (!row) return null
  const seconds = Number(row.value)
  return Number.isFinite(seconds) ? seconds : null
}
