// Signed-in wallets (ARCHITECTURE.md §4.2). A row exists once a wallet has signed in.
import type { Me } from '../contract'

type ProfileRow = { address: string; skr_name: string | null; sgt_mint: string | null; slot_limit: number }

/** Creates the wallet on first sign-in, refreshes last_seen_at after that, and returns its profile. */
export async function upsertWalletAndReadProfile(db: D1Database, address: string, nowSec: number): Promise<Me> {
  const [, profile, slots] = await db.batch([
    db
      .prepare(
        'INSERT INTO wallets (address, created_at, last_seen_at) VALUES (?1, ?2, ?2) ' +
          'ON CONFLICT (address) DO UPDATE SET last_seen_at = excluded.last_seen_at',
      )
      .bind(address, nowSec),
    profileStatement(db, address),
    slotsStatement(db, address),
  ])
  const me = toMe(profile?.results[0] as ProfileRow | undefined, slots?.results[0] as { used: number } | undefined)
  // The INSERT in the same batch guarantees the row.
  if (!me) throw new Error('wallet row missing after upsert')
  return me
}

export async function readProfile(db: D1Database, address: string): Promise<Me | null> {
  const [profile, slots] = await db.batch([profileStatement(db, address), slotsStatement(db, address)])
  return toMe(profile?.results[0] as ProfileRow | undefined, slots?.results[0] as { used: number } | undefined)
}

function profileStatement(db: D1Database, address: string) {
  return db.prepare('SELECT address, skr_name, sgt_mint, slot_limit FROM wallets WHERE address = ?1').bind(address)
}

function slotsStatement(db: D1Database, address: string) {
  return db.prepare('SELECT COUNT(DISTINCT mint) AS used FROM alarm_rules WHERE wallet_address = ?1').bind(address)
}

function toMe(row: ProfileRow | undefined, slots: { used: number } | undefined): Me | null {
  if (!row) return null
  return {
    address: row.address,
    skrName: row.skr_name,
    isSeeker: row.sgt_mint !== null,
    slotLimit: row.slot_limit,
    slotsUsed: slots?.used ?? 0,
  }
}
