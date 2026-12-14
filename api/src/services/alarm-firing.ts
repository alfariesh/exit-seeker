// From "a rule fired" to a stored event and a push (DATA.md §5, ARCHITECTURE.md §4.2 "Position snapshot", §4.4
// step 5). Shared by the poller and the admin simulation, so a simulated alarm takes the same path as a real one.
import { HOLDINGS_PROOF_MAX_AGE_MS, PORTFOLIO_MAX_HOLDINGS } from '../config/constants'
import type { AlarmLevel } from '../contract'
import { refreshRuleBalances } from '../db/alarm-rules'
import { type ArmedRuleRow, type EventRow, markDelivered, recordFirings } from '../db/poller'
import { alarmPushContent, alarmText } from '../domain/alarm-text'
import { roundPct, roundUsdOrNull } from '../domain/money'
import { pushData } from '../domain/push-payload'
import { type Measurement, positionValues, type WatchedPool } from '../domain/rules'
import { createCoinGeckoClient } from './coingecko'
import { fcmConfigFrom, FcmError } from './fcm'
import { deliverToWallet } from './push'

export type Firing = { rule: ArmedRuleRow; measurement: Measurement; pools: WatchedPool[] }

export type FiredEvent = EventRow & { data: Record<string, string> | null }

export type FiringResult = {
  events: FiredEvent[]
  /** Rules turned off because the wallet no longer holds the token (real firings only). */
  disabledRuleIds: string[]
  /** Simulated firings skipped because the wallet holds none of the token. */
  noPositionRuleIds: string[]
}

function toNumber(balance: string | null): number | null {
  if (balance === null) return null
  const n = Number(balance)
  return Number.isFinite(n) && n >= 0 ? n : null
}

/**
 * Just before rules fire, the wallet's holdings are read once (E1, one credit, cached 60 s). A zero balance turns
 * the rule off instead of firing; the fresh balance goes into the alarm. If that read fails, the snapshot is used.
 */
async function currentBalances(env: Env, wallet: string, rules: ArmedRuleRow[]): Promise<Map<string, number | null>> {
  const result = new Map<string, number | null>()
  try {
    const { rows, fetchedAtMs } = await createCoinGeckoClient(env).getWalletBalances(wallet)
    // When CoinGecko fails, the answer is an older copy (up to a day). Only a recent reading can say that the
    // token is gone; an old one must not switch the rule off, so the snapshot is used instead.
    if (Date.now() - fetchedAtMs > HOLDINGS_PROOF_MAX_AGE_MS) throw new Error('holdings too old')
    const known = rows.filter((r): r is typeof r & { balance: string } => r.balance !== null)
    await refreshRuleBalances(
      env.DB,
      wallet,
      known.map((r) => ({ mint: r.mint, balance: r.balance })),
    )
    // A full page may leave small holdings out; only a shorter list proves the token is gone.
    const complete = rows.length < PORTFOLIO_MAX_HOLDINGS
    for (const rule of rules) {
      const row = rows.find((r) => r.mint === rule.mint)
      if (row) result.set(rule.mint, toNumber(row.balance) ?? toNumber(rule.balance))
      else result.set(rule.mint, complete ? 0 : toNumber(rule.balance))
    }
  } catch (err) {
    console.warn(
      JSON.stringify({ msg: 'alarm_position_unavailable', name: err instanceof Error ? err.name : 'unknown' }),
    )
    for (const rule of rules) result.set(rule.mint, toNumber(rule.balance))
  }
  return result
}

export async function fireAlarms(
  env: Env,
  firings: Firing[],
  options: { simulated: boolean; nowSec: number },
): Promise<FiringResult> {
  const result: FiringResult = { events: [], disabledRuleIds: [], noPositionRuleIds: [] }
  if (firings.length === 0) return result
  const firedAt = new Date(options.nowSec * 1000).toISOString()

  const byWallet = new Map<string, Firing[]>()
  for (const f of firings) byWallet.set(f.rule.wallet_address, [...(byWallet.get(f.rule.wallet_address) ?? []), f])

  for (const [wallet, list] of byWallet) {
    const balances = await currentBalances(
      env,
      wallet,
      list.map((f) => f.rule),
    )
    for (const { rule, measurement, pools } of list) {
      const balance = balances.get(rule.mint) ?? null
      if (balance === 0) {
        if (options.simulated) result.noPositionRuleIds.push(rule.id)
        else result.disabledRuleIds.push(rule.id)
        continue
      }
      const values = positionValues(rule.mint, pools, balance)
      const paperValueUsd = roundUsdOrNull(values.paperValueUsd)
      const exitValueUsd = roundUsdOrNull(values.exitValueUsd)
      const text = alarmText({
        symbol: rule.symbol,
        measurement,
        paperValueUsd,
        exitValueUsd,
        simulated: options.simulated,
      })
      const id = crypto.randomUUID()
      const level: AlarmLevel = rule.level
      const data = pushData(
        alarmPushContent({
          eventId: id,
          ruleId: rule.id,
          level,
          mint: rule.mint,
          symbol: rule.symbol,
          text,
          paperValueUsd,
          exitValueUsd,
          firedAt,
          simulated: options.simulated,
        }),
      )
      result.events.push({
        id,
        ruleId: rule.id,
        wallet,
        mint: rule.mint,
        symbol: rule.symbol,
        headline: text.headline,
        speech: text.speech,
        detail: {
          type: measurement.type,
          pct: roundPct(measurement.pct),
          minutes: measurement.minutes,
          thresholdPct: rule.threshold_pct,
          windowMin: rule.window_min,
          paperValueUsd,
          exitValueUsd,
          title: text.title,
          message: text.message,
        },
        firedAt: options.nowSec,
        level,
        simulated: options.simulated,
        data,
      })
    }
  }
  await recordFirings(env.DB, result.events, result.disabledRuleIds, options.nowSec)
  if (result.disabledRuleIds.length > 0) {
    console.log(JSON.stringify({ msg: 'alarm_rules_disabled_no_position', count: result.disabledRuleIds.length }))
  }
  return result
}

export type EventDelivery = { eventId: string; devices: number; delivered: number }

/** Sends each event with a push level to every phone of its wallet; marks the events that reached a phone. */
export async function deliverEvents(env: Env, events: FiredEvent[]): Promise<EventDelivery[]> {
  const deliveries: EventDelivery[] = []
  const toSend = events.filter((e) => e.data !== null)
  if (toSend.length === 0) return deliveries
  const config = fcmConfigFrom(env)
  if (!config) {
    console.error(JSON.stringify({ msg: 'fcm_not_configured' }))
    return deliveries
  }
  for (const event of toSend) {
    if (!event.data) continue
    try {
      const r = await deliverToWallet(env.DB, config, event.wallet, event.data)
      deliveries.push({ eventId: event.id, devices: r.devices, delivered: r.delivered })
    } catch (err) {
      if (!(err instanceof FcmError)) throw err
      console.error(JSON.stringify({ msg: 'fcm_unusable', kind: err.kind }))
      deliveries.push({ eventId: event.id, devices: 0, delivered: 0 })
    }
  }
  await markDelivered(
    env.DB,
    deliveries.filter((d) => d.delivered > 0).map((d) => d.eventId),
  )
  return deliveries
}
