// The admin simulation (ROADMAP 4.3): a synthetic reading of an armed token's pools, built from its latest stored
// sample, goes through the same rules and alarm path as a real one. Every event is labelled "simulated" and no
// rule changes: no debounce is set, no candidate stored, no rule turned off.
import type { AdminSimulateResponse, SimulationKind } from '../contract'
import { readTokenRules } from '../db/poller'
import { parseSampleJson } from '../domain/pool-samples'
import { evaluateRule, type WatchedPool } from '../domain/rules'
import { simulatedSample } from '../domain/simulation'
import { AppError } from '../lib/errors'
import { deliverEvents, type Firing, fireAlarms } from './alarm-firing'

type Result = AdminSimulateResponse['results'][number]

export async function simulateAlarm(
  env: Env,
  input: { wallet: string; mint: string; dropPct: number; kind: SimulationKind },
  nowMs: number = Date.now(),
): Promise<AdminSimulateResponse> {
  const nowSec = Math.floor(nowMs / 1000)
  const { rules, poolRows, lastRunAt } = await readTokenRules(env.DB, input.wallet, input.mint)
  if (rules.length === 0) {
    throw new AppError(404, 'no_armed_rule', 'This wallet has no armed alarm for this token.')
  }
  const pools: WatchedPool[] = []
  for (const row of poolRows) {
    const history = parseSampleJson(row.minute_json)
    const last = history.at(-1)
    if (!last) continue
    pools.push({
      address: row.pool_address,
      now: simulatedSample(last, input.kind, input.dropPct, nowSec),
      priceChanges: { m5: null, m15: null, h1: null },
      history,
    })
  }
  if (pools.length === 0) {
    throw new AppError(409, 'no_samples', 'The watcher has no reading of this token yet. Try again in a minute.')
  }

  const results: Result[] = []
  const firings: Firing[] = []
  for (const rule of rules) {
    // Snooze, debounce and an earlier candidate are ignored: a demonstration must not depend on them.
    const decision = evaluateRule(
      input.mint,
      {
        type: rule.type,
        thresholdPct: rule.threshold_pct,
        windowMin: rule.window_min,
        snoozedUntil: null,
        lastFiredAt: null,
        pendingSince: null,
        balance: rule.balance === null ? null : Number(rule.balance),
      },
      pools,
      nowSec,
      lastRunAt,
    )
    const base = { ruleId: rule.id, type: rule.type, eventId: null, headline: null, devices: 0, delivered: 0 }
    if (decision.kind === 'fire') firings.push({ rule, measurement: decision.measurement, pools })
    else if (decision.kind === 'pending') results.push({ ...base, outcome: 'needs_confirmation' })
    else if (decision.kind === 'clear') results.push({ ...base, outcome: 'not_triggered' })
    else results.push({ ...base, outcome: 'unknown' })
  }

  const fired = await fireAlarms(env, firings, { simulated: true, nowSec })
  const deliveries = await deliverEvents(env, fired.events)
  for (const event of fired.events) {
    const rule = rules.find((r) => r.id === event.ruleId)
    if (!rule) continue
    const d = deliveries.find((x) => x.eventId === event.id)
    results.push({
      ruleId: rule.id,
      type: rule.type,
      outcome: 'fired',
      eventId: event.id,
      headline: event.headline,
      devices: d?.devices ?? 0,
      delivered: d?.delivered ?? 0,
    })
  }
  for (const id of fired.noPositionRuleIds) {
    const rule = rules.find((r) => r.id === id)
    if (!rule) continue
    results.push({
      ruleId: id,
      type: rule.type,
      outcome: 'no_position',
      eventId: null,
      headline: null,
      devices: 0,
      delivered: 0,
    })
  }
  return { simulated: true, results }
}
