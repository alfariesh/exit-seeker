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

/** The Genesis Token mint this wallet claimed, and which of `mints` other wallets' rows name. */
export async function readSeekerClaims(
  db: D1Database,
  address: string,
  mints: readonly string[],
): Promise<{ storedMint: string | null; claimedElsewhere: Set<string> }> {
  const own = db.prepare('SELECT sgt_mint FROM wallets WHERE address = ?1').bind(address)
  if (mints.length === 0) {
    const row = await own.first<{ sgt_mint: string | null }>()
    return { storedMint: row?.sgt_mint ?? null, claimedElsewhere: new Set() }
  }
  const placeholders = mints.map((_, i) => `?${i + 2}`).join(', ')
  const others = db
    .prepare(`SELECT sgt_mint FROM wallets WHERE address <> ?1 AND sgt_mint IN (${placeholders})`)
    .bind(address, ...mints)
  const [ownResult, othersResult] = await db.batch<{ sgt_mint: string | null }>([own, others])
  return {
    storedMint: ownResult?.results[0]?.sgt_mint ?? null,
    claimedElsewhere: new Set(
      (othersResult?.results ?? []).map((row) => row.sgt_mint).filter((mint): mint is string => mint !== null),
    ),
  }
}

/**
 * Gives `mint` and the larger slot limit to `address`, in one transaction: any other row that still names the mint
 * gives it up first, so the UNIQUE constraint on `sgt_mint` holds and one phone backs one wallet (D-047).
 */
export async function claimSeekerMint(
  db: D1Database,
  address: string,
  mint: string,
  seekerLimit: number,
  defaultLimit: number,
): Promise<void> {
  await db.batch([
    db
      .prepare('UPDATE wallets SET sgt_mint = NULL, slot_limit = ?3 WHERE sgt_mint = ?1 AND address <> ?2')
      .bind(mint, address, defaultLimit),
    db.prepare('UPDATE wallets SET sgt_mint = ?1, slot_limit = ?3 WHERE address = ?2').bind(mint, address, seekerLimit),
  ])
}

/** Back to the normal limit, if the row still names `mint` (another sign-in may have changed it meanwhile). */
export async function releaseSeekerMint(db: D1Database, address: string, mint: string, defaultLimit: number) {
  await db
    .prepare('UPDATE wallets SET sgt_mint = NULL, slot_limit = ?3 WHERE address = ?1 AND sgt_mint = ?2')
    .bind(address, mint, defaultLimit)
    .run()
}

export async function writeSkrName(db: D1Database, address: string, name: string | null): Promise<void> {
  await db.prepare('UPDATE wallets SET skr_name = ?2 WHERE address = ?1').bind(address, name).run()
}
