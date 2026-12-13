// Response cache rows (ARCHITECTURE.md §4.3, L2). `expires_at` is when the row may be dropped, in Unix seconds;
// rows with expires_at = 0 are service facts (see meta.ts) and never expire.

export async function readCacheRow(db: D1Database, key: string, nowSeconds: number): Promise<string | null> {
  const row = await db
    .prepare('SELECT value FROM cache WHERE key = ?1 AND (expires_at = 0 OR expires_at > ?2)')
    .bind(key, nowSeconds)
    .first<{ value: string }>()
  return row?.value ?? null
}

export async function writeCacheRow(db: D1Database, key: string, value: string, expiresAt: number): Promise<void> {
  await db
    .prepare(
      'INSERT INTO cache (key, value, expires_at) VALUES (?1, ?2, ?3) ' +
        'ON CONFLICT (key) DO UPDATE SET value = excluded.value, expires_at = excluded.expires_at',
    )
    .bind(key, value, expiresAt)
    .run()
}

export async function deleteCacheRow(db: D1Database, key: string): Promise<void> {
  await db.prepare('DELETE FROM cache WHERE key = ?1').bind(key).run()
}
