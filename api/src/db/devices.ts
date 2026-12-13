// Push devices (devices, ARCHITECTURE.md §4.2). One row per FCM registration token.
import { MAX_DEVICES_PER_WALLET } from '../config/constants'

export type DeviceInput = { fcmToken: string; model: string | null; appVersion: string | null }

/**
 * Registers a token for `wallet` and returns the device id. A token that already exists moves to this wallet
 * (the phone signed in with another wallet). Past the per-wallet limit, the device seen least recently goes.
 */
export async function registerDevice(
  db: D1Database,
  wallet: string,
  input: DeviceInput,
  id: string,
  nowSec: number,
): Promise<string> {
  const [upsert] = await db.batch([
    db
      .prepare(
        'INSERT INTO devices (id, wallet_address, fcm_token, model, app_version, created_at, last_seen_at) ' +
          'VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?6) ' +
          'ON CONFLICT (fcm_token) DO UPDATE SET wallet_address = excluded.wallet_address, model = excluded.model, ' +
          'app_version = excluded.app_version, last_seen_at = excluded.last_seen_at RETURNING id',
      )
      .bind(id, wallet, input.fcmToken, input.model, input.appVersion, nowSec),
    db
      .prepare(
        'DELETE FROM devices WHERE wallet_address = ?1 AND id NOT IN ' +
          '(SELECT id FROM devices WHERE wallet_address = ?1 ORDER BY last_seen_at DESC, created_at DESC LIMIT ?2)',
      )
      .bind(wallet, MAX_DEVICES_PER_WALLET),
  ])
  const row = upsert?.results[0] as { id: string } | undefined
  // RETURNING always yields the inserted or updated row.
  if (!row) throw new Error('device row missing after upsert')
  return row.id
}

/** Deletes one of the wallet's devices. False when there is no such device for this wallet. */
export async function deleteDevice(db: D1Database, wallet: string, id: string): Promise<boolean> {
  const result = await db.prepare('DELETE FROM devices WHERE id = ?1 AND wallet_address = ?2').bind(id, wallet).run()
  return result.meta.changes > 0
}

export async function listDeviceTokens(db: D1Database, wallet: string): Promise<string[]> {
  const { results } = await db
    .prepare('SELECT fcm_token FROM devices WHERE wallet_address = ?1 ORDER BY last_seen_at DESC')
    .bind(wallet)
    .all<{ fcm_token: string }>()
  return results.map((r) => r.fcm_token)
}

/** Removes tokens FCM reported as gone. One statement for the whole list. */
export async function deleteDeviceTokens(db: D1Database, tokens: string[]): Promise<void> {
  if (tokens.length === 0) return
  await db
    .prepare('DELETE FROM devices WHERE fcm_token IN (SELECT value FROM json_each(?1))')
    .bind(JSON.stringify(tokens))
    .run()
}
