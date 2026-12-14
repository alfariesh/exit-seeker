// SQL of the poller (ARCHITECTURE.md §4.4): all reads of a run in one batch, all writes in another. Lists travel as
// one JSON parameter read with json_each, so a run never sends one query per pool or per rule.
import type { AlarmLevel, AlarmRuleType, AlarmWindow } from '../contract'
import { parsePollerLastRun, pollerLastRunQuery, pollerLastRunStatement } from './meta'

export type ArmedRuleRow = {
  id: string
  wallet_address: string
  mint: string
  symbol: string
  type: AlarmRuleType
  threshold_pct: number
  window_min: AlarmWindow
  level: AlarmLevel
  snoozed_until: number | null
  last_fired_at: number | null
  pending_since: number | null
  balance: string | null
}

export type PoolRow = { pool_address: string; mint: string; dex: string; minute_json: string; hourly_json: string }

const ARMED_RULE_COLUMNS =
  'id, wallet_address, mint, symbol, type, threshold_pct, window_min, level, snoozed_until, last_fired_at, ' +
  'pending_since, balance'
const POOL_LIST_PREFIX = 'poller:pools:'

export type PollerInput = {
  rules: ArmedRuleRow[]
  /** Fresh pool lists by mint (E5, refreshed hourly). */
  poolLists: Map<string, string[]>
  /** Stored samples of the pools of every armed token. */
  poolRows: PoolRow[]
  /** The previous finished run. */
  lastRunAt: number | null
}

function parseList(json: string): string[] | null {
  try {
    const raw: unknown = JSON.parse(json)
    return Array.isArray(raw) && raw.every((a) => typeof a === 'string') ? (raw as string[]) : null
  } catch {
    return null
  }
}

export async function readPollerInput(db: D1Database, nowSec: number): Promise<PollerInput> {
  const [rules, lists, pools, lastRun] = await db.batch([
    db.prepare(`SELECT ${ARMED_RULE_COLUMNS} FROM alarm_rules WHERE enabled = 1`),
    db.prepare("SELECT key, value FROM cache WHERE key LIKE 'poller:pools:%' AND expires_at > ?1").bind(nowSec),
    db.prepare(
      'SELECT pool_address, mint, dex, minute_json, hourly_json FROM pool_state ' +
        'WHERE mint IN (SELECT DISTINCT mint FROM alarm_rules WHERE enabled = 1)',
    ),
    pollerLastRunQuery(db),
  ])
  const poolLists = new Map<string, string[]>()
  for (const row of (lists?.results ?? []) as { key: string; value: string }[]) {
    const list = parseList(row.value)
    if (list) poolLists.set(row.key.slice(POOL_LIST_PREFIX.length), list)
  }
  return {
    rules: (rules?.results ?? []) as ArmedRuleRow[],
    poolLists,
    poolRows: (pools?.results ?? []) as PoolRow[],
    lastRunAt: parsePollerLastRun(lastRun?.results[0] as { value: string } | undefined),
  }
}

/** The armed rules of one wallet for one token and that token's stored pools (for a simulation). */
export async function readTokenRules(
  db: D1Database,
  wallet: string,
  mint: string,
): Promise<{ rules: ArmedRuleRow[]; poolRows: PoolRow[]; lastRunAt: number | null }> {
  const [rules, pools, lastRun] = await db.batch([
    db
      .prepare(
        `SELECT ${ARMED_RULE_COLUMNS} FROM alarm_rules WHERE wallet_address = ?1 AND mint = ?2 AND enabled = 1 ` +
          'ORDER BY created_at, id',
      )
      .bind(wallet, mint),
    db.prepare('SELECT pool_address, mint, dex, minute_json, hourly_json FROM pool_state WHERE mint = ?1').bind(mint),
    pollerLastRunQuery(db),
  ])
  return {
    rules: (rules?.results ?? []) as ArmedRuleRow[],
    poolRows: (pools?.results ?? []) as PoolRow[],
    lastRunAt: parsePollerLastRun(lastRun?.results[0] as { value: string } | undefined),
  }
}

export type PoolWrite = { address: string; mint: string; dex: string; minuteJson: string; hourlyJson: string }

export type PollerWrites = {
  pools: PoolWrite[]
  poolLists: { mint: string; addresses: string[] }[]
  /** New `pending_since` per rule; null clears it. */
  pending: { id: string; since: number | null }[]
  /** Once an hour: drop expired nonces and cache rows. */
  sweep: boolean
}

export async function writePollerResults(
  db: D1Database,
  writes: PollerWrites,
  nowSec: number,
  poolListSeconds: number,
): Promise<void> {
  const statements: D1PreparedStatement[] = []
  if (writes.pools.length > 0) {
    statements.push(
      db
        .prepare(
          'INSERT INTO pool_state (pool_address, mint, dex, minute_json, hourly_json, updated_at) ' +
            "SELECT json_extract(value, '$.a'), json_extract(value, '$.m'), json_extract(value, '$.d'), " +
            "json_extract(value, '$.mj'), json_extract(value, '$.hj'), ?2 FROM json_each(?1) WHERE true " +
            'ON CONFLICT (pool_address) DO UPDATE SET mint = excluded.mint, dex = excluded.dex, ' +
            'minute_json = excluded.minute_json, hourly_json = excluded.hourly_json, updated_at = excluded.updated_at',
        )
        .bind(
          JSON.stringify(
            writes.pools.map((p) => ({ a: p.address, m: p.mint, d: p.dex, mj: p.minuteJson, hj: p.hourlyJson })),
          ),
          nowSec,
        ),
    )
  }
  if (writes.poolLists.length > 0) {
    statements.push(
      db
        .prepare(
          'INSERT OR REPLACE INTO cache (key, value, expires_at) ' +
            "SELECT ?2 || json_extract(value, '$.m'), json_extract(value, '$.l'), ?3 FROM json_each(?1)",
        )
        .bind(
          JSON.stringify(writes.poolLists.map((l) => ({ m: l.mint, l: JSON.stringify(l.addresses) }))),
          POOL_LIST_PREFIX,
          nowSec + poolListSeconds,
        ),
    )
  }
  if (writes.pending.length > 0) {
    statements.push(
      db
        .prepare(
          "UPDATE alarm_rules SET pending_since = (SELECT json_extract(value, '$.p') FROM json_each(?1) " +
            "WHERE json_extract(value, '$.id') = alarm_rules.id) " +
            "WHERE id IN (SELECT json_extract(value, '$.id') FROM json_each(?1))",
        )
        .bind(JSON.stringify(writes.pending.map((p) => ({ id: p.id, p: p.since })))),
    )
  }
  // Every run: samples are "carried forward", which is only true while the pool is being read. A token that is
  // no longer watched loses its samples at once, so re-arming it starts clean instead of comparing with old values.
  statements.push(
    db.prepare('DELETE FROM pool_state WHERE mint NOT IN (SELECT DISTINCT mint FROM alarm_rules WHERE enabled = 1)'),
  )
  if (writes.sweep) {
    statements.push(
      db.prepare('DELETE FROM nonces WHERE expires_at < ?1').bind(nowSec),
      db.prepare('DELETE FROM cache WHERE expires_at < ?1').bind(nowSec),
    )
  }
  statements.push(pollerLastRunStatement(db, nowSec))
  await db.batch(statements)
}

export type EventRow = {
  id: string
  ruleId: string
  wallet: string
  mint: string
  symbol: string
  headline: string
  speech: string
  detail: Record<string, unknown>
  firedAt: number
  level: AlarmLevel
  simulated: boolean
}

/**
 * Stores fired events. A real firing sets `last_fired_at` (the debounce) and clears any candidate; rules whose
 * wallet no longer holds the token are turned off instead of firing. A simulated event changes no rule.
 */
export async function recordFirings(
  db: D1Database,
  events: EventRow[],
  disabledRuleIds: string[],
  nowSec: number,
): Promise<void> {
  const statements: D1PreparedStatement[] = []
  if (events.length > 0) {
    statements.push(
      db
        .prepare(
          'INSERT INTO alarm_events (id, rule_id, wallet_address, mint, symbol, headline, speech, detail_json, ' +
            'fired_at, delivered, level, simulated) ' +
            "SELECT json_extract(value, '$.id'), json_extract(value, '$.r'), json_extract(value, '$.w'), " +
            "json_extract(value, '$.m'), json_extract(value, '$.s'), json_extract(value, '$.h'), " +
            "json_extract(value, '$.sp'), json_extract(value, '$.d'), json_extract(value, '$.t'), 0, " +
            "json_extract(value, '$.l'), json_extract(value, '$.sim') FROM json_each(?1)",
        )
        .bind(
          JSON.stringify(
            events.map((e) => ({
              id: e.id,
              r: e.ruleId,
              w: e.wallet,
              m: e.mint,
              s: e.symbol,
              h: e.headline,
              sp: e.speech,
              d: JSON.stringify(e.detail),
              t: e.firedAt,
              l: e.level,
              sim: e.simulated ? 1 : 0,
            })),
          ),
        ),
    )
    const real = events.filter((e) => !e.simulated).map((e) => e.ruleId)
    if (real.length > 0) {
      statements.push(
        db
          .prepare(
            'UPDATE alarm_rules SET last_fired_at = ?2, pending_since = NULL WHERE id IN (SELECT value FROM json_each(?1))',
          )
          .bind(JSON.stringify(real), nowSec),
      )
    }
  }
  if (disabledRuleIds.length > 0) {
    statements.push(
      db
        .prepare(
          'UPDATE alarm_rules SET enabled = 0, pending_since = NULL WHERE id IN (SELECT value FROM json_each(?1))',
        )
        .bind(JSON.stringify(disabledRuleIds)),
    )
  }
  if (statements.length > 0) await db.batch(statements)
}

export async function markDelivered(db: D1Database, eventIds: string[]): Promise<void> {
  if (eventIds.length === 0) return
  await db
    .prepare('UPDATE alarm_events SET delivered = 1 WHERE id IN (SELECT value FROM json_each(?1))')
    .bind(JSON.stringify(eventIds))
    .run()
}
