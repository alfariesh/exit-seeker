// Sign-in nonces (ARCHITECTURE.md §4.2). Single use: the consuming UPDATE only matches an unused, unexpired row,
// so two requests with the same nonce can never both succeed, even at the same moment.

export async function insertNonce(db: D1Database, nonce: string, expiresAtSec: number): Promise<void> {
  await db.prepare('INSERT INTO nonces (nonce, expires_at) VALUES (?1, ?2)').bind(nonce, expiresAtSec).run()
}

export type NonceRow = { expiresAt: number; usedAt: number | null }

export async function readNonce(db: D1Database, nonce: string): Promise<NonceRow | null> {
  const row = await db
    .prepare('SELECT expires_at, used_at FROM nonces WHERE nonce = ?1')
    .bind(nonce)
    .first<{ expires_at: number; used_at: number | null }>()
  return row ? { expiresAt: row.expires_at, usedAt: row.used_at } : null
}

/** Marks the nonce used. True only for the one caller that found it unused and unexpired. */
export async function consumeNonce(db: D1Database, nonce: string, nowSec: number): Promise<boolean> {
  const row = await db
    .prepare('UPDATE nonces SET used_at = ?2 WHERE nonce = ?1 AND used_at IS NULL AND expires_at > ?2 RETURNING nonce')
    .bind(nonce, nowSec)
    .first<{ nonce: string }>()
  return row !== null
}
