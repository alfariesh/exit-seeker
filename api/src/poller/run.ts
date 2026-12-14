// The poller (ARCHITECTURE.md §4.4, DATA.md §5): every minute, read the armed tokens' watched pools from E6, keep
// change-only samples, evaluate every rule and fire alarms. It never throws past the scheduled handler.
import {
  MAX_WATCHED_POOLS,
  POLLER_MAX_LIST_REFRESHES,
  POLLER_POOL_LIST_SECONDS,
  POOLS_PER_ARMED_TOKEN,
} from '../config/constants'
import { type ArmedRuleRow, type PollerWrites, type PoolRow, readPollerInput, writePollerResults } from '../db/poller'
import { appendSample, parseSampleJson, sampleFromPool, toTuple } from '../domain/pool-samples'
import { orientPool, type RawPool } from '../domain/pools'
import { evaluateRule, type PriceChanges, type WatchedPool } from '../domain/rules'
import { deliverEvents, type Firing, fireAlarms } from '../services/alarm-firing'
import { createCoinGeckoClient } from '../services/coingecko'
import { createTokenData } from '../services/token-data'

export type PollerReport = {
  ranAt: string
  skipped: 'credit_reduced' | null
  rules: number
  tokens: number
  pools: number
  unknownPools: number
  listRefreshes: number
  listRefreshFailures: number
  failedBatches: number
  poolsWritten: number
  pending: number
  fired: number
  disabled: number
  swept: boolean
}

const NO_CHANGES: PriceChanges = { m5: null, m15: null, h1: null }

function toBalance(value: string | null): number | null {
  if (value === null) return null
  const n = Number(value)
  return Number.isFinite(n) && n >= 0 ? n : null
}

/** The stored top pools of a token by their last sell-side USD, as a fallback list when E5 cannot be read. */
function fallbackList(rows: PoolRow[]): string[] {
  return rows
    .map((r) => ({ address: r.pool_address, usd: parseSampleJson(r.minute_json).at(-1)?.quoteUsd ?? -1 }))
    .sort((a, b) => b.usd - a.usd)
    .slice(0, POOLS_PER_ARMED_TOKEN)
    .map((r) => r.address)
}

export async function runPoller(
  env: Env,
  waitUntil: (promise: Promise<unknown>) => void,
  nowMs: number = Date.now(),
): Promise<PollerReport> {
  const nowSec = Math.floor(nowMs / 1000)
  const minute = new Date(nowMs).getUTCMinutes()
  const report: PollerReport = {
    ranAt: new Date(nowSec * 1000).toISOString(),
    skipped: null,
    rules: 0,
    tokens: 0,
    pools: 0,
    unknownPools: 0,
    listRefreshes: 0,
    listRefreshFailures: 0,
    failedBatches: 0,
    poolsWritten: 0,
    pending: 0,
    fired: 0,
    disabled: 0,
    swept: minute === 0,
  }
  const coingecko = createCoinGeckoClient(env)
  // Above 80 % of the daily credit budget the poller runs every other minute (DATA.md §5). It keeps that pace
  // above 95 % as well: only the app's traffic goes cache-only there, the watch goes on.
  if ((await coingecko.creditLevel()) !== 'normal' && minute % 2 === 1) {
    report.skipped = 'credit_reduced'
    return report
  }

  const input = await readPollerInput(env.DB, nowSec)
  const rulesByMint = new Map<string, ArmedRuleRow[]>()
  for (const r of input.rules) rulesByMint.set(r.mint, [...(rulesByMint.get(r.mint) ?? []), r])
  const rowsByMint = new Map<string, PoolRow[]>()
  const rowByPool = new Map<string, PoolRow>()
  for (const row of input.poolRows) {
    rowsByMint.set(row.mint, [...(rowsByMint.get(row.mint) ?? []), row])
    rowByPool.set(row.pool_address, row)
  }
  report.rules = input.rules.length
  report.tokens = rulesByMint.size

  const writes: PollerWrites = { pools: [], poolLists: [], pending: [], sweep: report.swept }
  const tokenData = createTokenData(coingecko)

  // 1. Watched pools: the top pools of each armed token, from a list refreshed hourly.
  const listByMint = new Map<string, string[]>()
  for (const mint of rulesByMint.keys()) {
    const fresh = input.poolLists.get(mint)
    if (fresh) {
      listByMint.set(mint, fresh)
      continue
    }
    if (report.listRefreshes < POLLER_MAX_LIST_REFRESHES) {
      report.listRefreshes++
      try {
        const addresses = await tokenData.getExitPoolAddresses(mint, POOLS_PER_ARMED_TOKEN)
        listByMint.set(mint, addresses)
        writes.poolLists.push({ mint, addresses })
        continue
      } catch (err) {
        report.listRefreshFailures++
        console.warn(
          JSON.stringify({ msg: 'poller_pool_list_failed', name: err instanceof Error ? err.name : 'unknown' }),
        )
      }
    }
    listByMint.set(mint, fallbackList(rowsByMint.get(mint) ?? []))
  }
  const addresses = [...new Set([...listByMint.values()].flat())].slice(0, MAX_WATCHED_POOLS)
  report.pools = addresses.length

  // 2. Pool state, live (≤ 3 calls at the cap of 150 pools).
  const live = new Map<string, RawPool>()
  if (addresses.length > 0) {
    const { pools, failedBatches } = await tokenData.getPoolsLive(addresses)
    report.failedBatches = failedBatches
    for (const p of pools) live.set(p.address, p)
  }

  // 3–4. Samples and rules, token by token.
  const firings: Firing[] = []
  const watched = new Set(addresses)
  for (const [mint, rules] of rulesByMint) {
    const pools: WatchedPool[] = []
    for (const address of listByMint.get(mint) ?? []) {
      if (!watched.has(address)) continue
      const row = rowByPool.get(address)
      const history = row ? parseSampleJson(row.minute_json) : []
      const raw = live.get(address)
      const snapshot = raw ? orientPool(raw, mint) : null
      const now = snapshot ? sampleFromPool(snapshot, nowSec) : null
      if (now === null) report.unknownPools++
      const priceChanges: PriceChanges =
        raw && snapshot?.tokenIsBase
          ? { m5: raw.priceChangeM5Pct ?? null, m15: raw.priceChangeM15Pct ?? null, h1: raw.priceChangeH1Pct ?? null }
          : NO_CHANGES
      pools.push({ address, now, priceChanges, history })

      if (now && raw) {
        const next = appendSample({ minute: history, hourly: row ? parseSampleJson(row.hourly_json) : [] }, now)
        if (next.changed) {
          writes.pools.push({
            address,
            mint,
            dex: raw.dexId,
            minuteJson: JSON.stringify(next.minute.map(toTuple)),
            hourlyJson: JSON.stringify(next.hourly.map(toTuple)),
          })
        }
      }
    }

    for (const rule of rules) {
      const decision = evaluateRule(
        mint,
        {
          type: rule.type,
          thresholdPct: rule.threshold_pct,
          windowMin: rule.window_min,
          snoozedUntil: rule.snoozed_until,
          lastFiredAt: rule.last_fired_at,
          pendingSince: rule.pending_since,
          balance: toBalance(rule.balance),
        },
        pools,
        nowSec,
        input.lastRunAt,
      )
      if (decision.kind === 'fire') firings.push({ rule, measurement: decision.measurement, pools })
      else if (decision.kind === 'pending') writes.pending.push({ id: rule.id, since: nowSec })
      else if ((decision.kind === 'clear' || decision.kind === 'quiet') && rule.pending_since !== null) {
        writes.pending.push({ id: rule.id, since: null })
      }
    }
  }
  report.poolsWritten = writes.pools.length
  report.pending = writes.pending.filter((p) => p.since !== null).length

  // Samples first, so a failed firing never loses this minute's data; the run time is recorded with them.
  await writePollerResults(env.DB, writes, nowSec, POLLER_POOL_LIST_SECONDS)

  // 5. Fire: store events, then push in the background.
  if (firings.length > 0) {
    const fired = await fireAlarms(env, firings, { simulated: false, nowSec })
    report.fired = fired.events.length
    report.disabled = fired.disabledRuleIds.length
    if (fired.events.length > 0) {
      waitUntil(
        deliverEvents(env, fired.events).catch((err: unknown) => {
          console.error(
            JSON.stringify({ msg: 'alarm_delivery_failed', message: err instanceof Error ? err.message : String(err) }),
          )
        }),
      )
    }
  }
  return report
}
