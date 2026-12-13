// Alarm rules (alarm_rules, ARCHITECTURE.md §4.2). Inserts and re-enables carry the slot and capacity checks in
// their own WHERE clause, so two requests at once cannot both take the last slot; the route reads the same
// numbers first only to explain a refusal.
import type { AlarmEvent, AlarmLevel, AlarmRule, AlarmRuleType, AlarmWindow } from '../contract'

type RuleRow = {
  id: string
  mint: string
  symbol: string
  type: AlarmRuleType
  threshold_pct: number
  window_min: AlarmWindow
  level: AlarmLevel
  enabled: number
  snoozed_until: number | null
}

const RULE_COLUMNS = 'id, mint, symbol, type, threshold_pct, window_min, level, enabled, snoozed_until'

export function toAlarmRule(row: RuleRow, nowSec: number): AlarmRule {
  return {
    id: row.id,
    mint: row.mint,
    symbol: row.symbol,
    type: row.type,
    thresholdPct: row.threshold_pct,
    windowMin: row.window_min,
    level: row.level,
    enabled: row.enabled === 1,
    snoozedUntil:
      row.snoozed_until !== null && row.snoozed_until > nowSec
        ? new Date(row.snoozed_until * 1000).toISOString()
        : null,
  }
}

export type RuleState = {
  rows: RuleRow[]
  /** Null when the wallet has no row (it never signed in, or data was reset). */
  slotLimit: number | null
  /** Tokens with an enabled rule, across all wallets. */
  armedMints: Set<string>
}

/** The wallet's rules, its slot limit and every armed token, in one round trip. */
export async function readRuleState(db: D1Database, wallet: string): Promise<RuleState> {
  const [rules, limit, armed] = await db.batch([
    db
      .prepare(`SELECT ${RULE_COLUMNS} FROM alarm_rules WHERE wallet_address = ?1 ORDER BY created_at, id`)
      .bind(wallet),
    db.prepare('SELECT slot_limit FROM wallets WHERE address = ?1').bind(wallet),
    db.prepare('SELECT DISTINCT mint FROM alarm_rules WHERE enabled = 1'),
  ])
  return {
    rows: (rules?.results ?? []) as RuleRow[],
    slotLimit: (limit?.results[0] as { slot_limit: number } | undefined)?.slot_limit ?? null,
    armedMints: new Set(((armed?.results ?? []) as { mint: string }[]).map((r) => r.mint)),
  }
}

export async function readRule(db: D1Database, wallet: string, id: string): Promise<RuleRow | null> {
  return db
    .prepare(`SELECT ${RULE_COLUMNS} FROM alarm_rules WHERE id = ?1 AND wallet_address = ?2`)
    .bind(id, wallet)
    .first<RuleRow>()
}

export type NewRule = {
  id: string
  wallet: string
  mint: string
  symbol: string
  type: AlarmRuleType
  thresholdPct: number
  windowMin: AlarmWindow
  level: AlarmLevel
  enabled: boolean
  balance: string | null
  createdAt: number
}

// Shared guards. ?2 wallet, ?3 mint, ?9 enabled (0/1), ?12 the most tokens that may be armed at once.
const SLOT_GUARD =
  '(EXISTS (SELECT 1 FROM alarm_rules WHERE wallet_address = ?2 AND mint = ?3) ' +
  'OR (SELECT COUNT(DISTINCT mint) FROM alarm_rules WHERE wallet_address = ?2) < ' +
  '(SELECT slot_limit FROM wallets WHERE address = ?2))'
const CAPACITY_GUARD =
  '(?9 = 0 OR EXISTS (SELECT 1 FROM alarm_rules WHERE mint = ?3 AND enabled = 1) ' +
  'OR (SELECT COUNT(DISTINCT mint) FROM alarm_rules WHERE enabled = 1) < ?12)'

/** Inserts the rule when the slot and capacity guards allow it. False when nothing was inserted. */
export async function insertRule(db: D1Database, rule: NewRule, maxArmedTokens: number): Promise<boolean> {
  const result = await db
    .prepare(
      'INSERT INTO alarm_rules (id, wallet_address, mint, symbol, type, threshold_pct, window_min, level, enabled, ' +
        'balance, created_at) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11 ' +
        `WHERE ${SLOT_GUARD} AND ${CAPACITY_GUARD} ` +
        'ON CONFLICT (wallet_address, mint, type) DO NOTHING',
    )
    .bind(
      rule.id,
      rule.wallet,
      rule.mint,
      rule.symbol,
      rule.type,
      rule.thresholdPct,
      rule.windowMin,
      rule.level,
      rule.enabled ? 1 : 0,
      rule.balance,
      rule.createdAt,
      maxArmedTokens,
    )
    .run()
  return result.meta.changes > 0
}

export type RuleChange = {
  thresholdPct: number
  windowMin: AlarmWindow
  level: AlarmLevel
  enabled: boolean
  /** Undefined keeps the stored snapshot (the portfolio could not be read). */
  balance: string | null | undefined
}

/** Updates the rule; turning it on passes the capacity guard first. False when nothing was updated. */
export async function updateRule(
  db: D1Database,
  wallet: string,
  id: string,
  mint: string,
  change: RuleChange,
  maxArmedTokens: number,
): Promise<boolean> {
  const keepBalance = change.balance === undefined ? 1 : 0
  // ?3 mint, ?7 enabled and ?10 the cap, as in CAPACITY_GUARD but numbered for this statement. A rule that is
  // already on does not need the guard: its token is armed already.
  const capacityGuard =
    '(?7 = 0 OR EXISTS (SELECT 1 FROM alarm_rules WHERE mint = ?3 AND enabled = 1) ' +
    'OR (SELECT COUNT(DISTINCT mint) FROM alarm_rules WHERE enabled = 1) < ?10)'
  const result = await db
    .prepare(
      'UPDATE alarm_rules SET threshold_pct = ?4, window_min = ?5, level = ?6, enabled = ?7, ' +
        'balance = CASE WHEN ?8 = 1 THEN balance ELSE ?9 END ' +
        `WHERE id = ?1 AND wallet_address = ?2 AND mint = ?3 AND (enabled = 1 OR ${capacityGuard})`,
    )
    .bind(
      id,
      wallet,
      mint,
      change.thresholdPct,
      change.windowMin,
      change.level,
      change.enabled ? 1 : 0,
      keepBalance,
      change.balance ?? null,
      maxArmedTokens,
    )
    .run()
  return result.meta.changes > 0
}

export async function deleteRule(db: D1Database, wallet: string, id: string): Promise<boolean> {
  const result = await db
    .prepare('DELETE FROM alarm_rules WHERE id = ?1 AND wallet_address = ?2')
    .bind(id, wallet)
    .run()
  return result.meta.changes > 0
}

/** The wallet's oldest enabled rule, for naming a token in a test alarm. */
export async function firstArmedToken(
  db: D1Database,
  wallet: string,
): Promise<{ mint: string; symbol: string } | null> {
  return db
    .prepare(
      'SELECT mint, symbol FROM alarm_rules WHERE wallet_address = ?1 AND enabled = 1 ORDER BY created_at LIMIT 1',
    )
    .bind(wallet)
    .first<{ mint: string; symbol: string }>()
}

/**
 * Refreshes the position snapshot of the wallet's rules from a portfolio just read (ARCHITECTURE.md §4.2). Only
 * tokens in the list are touched: one missing from it may be dust left out of the list, not a zero balance; the
 * poller checks for zero before an alarm fires. One statement; rows whose balance is unchanged are not written.
 */
export async function refreshRuleBalances(
  db: D1Database,
  wallet: string,
  holdings: { mint: string; balance: string }[],
): Promise<void> {
  if (holdings.length === 0) return
  const pairs = JSON.stringify(holdings.map((h) => ({ m: h.mint, b: h.balance })))
  await db
    .prepare(
      "UPDATE alarm_rules SET balance = (SELECT json_extract(value, '$.b') FROM json_each(?2) " +
        "WHERE json_extract(value, '$.m') = alarm_rules.mint) " +
        'WHERE wallet_address = ?1 AND EXISTS (SELECT 1 FROM json_each(?2) ' +
        "WHERE json_extract(value, '$.m') = alarm_rules.mint AND json_extract(value, '$.b') IS NOT alarm_rules.balance)",
    )
    .bind(wallet, pairs)
    .run()
}

/** Snoozes the rule until `until` and forgets any unconfirmed candidate. False when the rule is not the wallet's. */
export async function snoozeRule(db: D1Database, wallet: string, id: string, until: number): Promise<boolean> {
  const result = await db
    .prepare('UPDATE alarm_rules SET snoozed_until = ?3, pending_since = NULL WHERE id = ?1 AND wallet_address = ?2')
    .bind(id, wallet, until)
    .run()
  return result.meta.changes > 0
}

type EventRow = {
  id: string
  rule_id: string
  mint: string
  symbol: string
  headline: string
  speech: string
  detail_json: string
  fired_at: number
  level: AlarmLevel
  simulated: number
}

function money(detail: Record<string, unknown>, key: string): number | null {
  const v = detail[key]
  return typeof v === 'number' && Number.isFinite(v) ? v : null
}

function toAlarmEvent(row: EventRow): AlarmEvent {
  let detail: Record<string, unknown> = {}
  try {
    const parsed: unknown = JSON.parse(row.detail_json)
    if (parsed && typeof parsed === 'object') detail = parsed as Record<string, unknown>
  } catch {
    // An unreadable detail only loses the two values; the event itself still shows.
  }
  return {
    id: row.id,
    ruleId: row.rule_id,
    mint: row.mint,
    symbol: row.symbol,
    headline: row.headline,
    speech: row.speech,
    paperValueUsd: money(detail, 'paperValueUsd'),
    exitValueUsd: money(detail, 'exitValueUsd'),
    level: row.level,
    simulated: row.simulated === 1,
    firedAt: new Date(row.fired_at * 1000).toISOString(),
  }
}

/** The wallet's fired alarms, newest first. */
export async function listAlarmEvents(db: D1Database, wallet: string, limit: number): Promise<AlarmEvent[]> {
  const { results } = await db
    .prepare(
      'SELECT id, rule_id, mint, symbol, headline, speech, detail_json, fired_at, level, simulated FROM alarm_events ' +
        'WHERE wallet_address = ?1 ORDER BY fired_at DESC, id LIMIT ?2',
    )
    .bind(wallet, limit)
    .all<EventRow>()
  return results.map(toAlarmEvent)
}
