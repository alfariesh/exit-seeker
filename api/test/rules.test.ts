import { describe, expect, it } from 'vitest'

import { alarmText, formatUsd } from '../src/domain/alarm-text'
import { appendSample, type PoolSample, type PoolSeries, pruneMinuteSamples } from '../src/domain/pool-samples'
import {
  CONFIRM_MAX_GAP_SECONDS,
  DEBOUNCE_SECONDS,
  type Decision,
  evaluateRule,
  exitGapChange,
  liquidityDrop,
  positionValues,
  priceDrop,
  type RuleState,
  type WatchedPool,
} from '../src/domain/rules'
import { simulatedSample } from '../src/domain/simulation'

// Rule evaluation on synthetic series (ROADMAP 4.3): slow bleed, sudden drain, recovery, missing data, SOL price
// move. A series is run minute by minute the way the poller runs it: evaluate against the stored history, then
// store the sample (change-only) and keep the rule's candidate state.

const MINT = 'So11111111111111111111111111111111111111113'
const T0 = 1_800_000_000
const SOL = 200

/** A pool reading: `sol` units of SOL on the payout side at `solPrice`, the token at `price`. */
function reading(ts: number, sol: number, solPrice = SOL, price = 0.01, tokenSideUsd = sol * solPrice): PoolSample {
  return { ts, quoteBalance: sol, quoteUsd: sol * solPrice, priceUsd: price, tokenSideUsd }
}

function pool(now: PoolSample | null, history: PoolSample[], address = 'pool-a'): WatchedPool {
  return { address, now, priceChanges: { m5: null, m15: null, h1: null }, history }
}

const liquidityRule = (extra: Partial<RuleState> = {}): RuleState => ({
  type: 'liquidity_drop',
  thresholdPct: 20,
  windowMin: 15,
  snoozedUntil: null,
  lastFiredAt: null,
  pendingSince: null,
  balance: 1_000_000,
  ...extra,
})

type Step = { minute: number; decision: Decision }

/** Runs readings (one per minute) through the rule with the poller's state handling. */
function runSeries(readings: (PoolSample | null)[], rule: RuleState): Step[] {
  let series: PoolSeries = { minute: [], hourly: [] }
  let state = { ...rule }
  const steps: Step[] = []
  readings.forEach((now, minute) => {
    const ts = T0 + minute * 60
    const decision = evaluateRule(MINT, state, [pool(now, series.minute)], ts)
    steps.push({ minute, decision })
    if (decision.kind === 'pending') state = { ...state, pendingSince: ts }
    else if (decision.kind === 'fire') state = { ...state, pendingSince: null, lastFiredAt: ts }
    else if (decision.kind === 'clear' || decision.kind === 'quiet') state = { ...state, pendingSince: null }
    if (now) series = appendSample(series, { ...now, ts })
  })
  return steps
}

const kinds = (steps: Step[]) => steps.map((s) => s.decision.kind)

describe('liquidity_drop on synthetic series', () => {
  it('slow bleed: fires once the drop has passed the threshold on two consecutive samples', () => {
    // 2 % of the starting liquidity leaves every minute.
    const readings = Array.from({ length: 14 }, (_, m) => reading(0, 100 - 2 * m))
    const steps = runSeries(readings, liquidityRule())
    // Minute 0 has nothing to compare with; minutes 1–9 stay under 20 %; minute 10 (−20 %) is a candidate and
    // minute 11 (−22 %) confirms it; then the debounce keeps it quiet.
    expect(kinds(steps)).toEqual(['unknown', ...Array<string>(9).fill('clear'), 'pending', 'fire', 'quiet', 'quiet'])
    const fired = steps[11]?.decision
    expect(fired).toMatchObject({ kind: 'fire', measurement: { type: 'liquidity_drop', minutes: 10 } })
    if (fired?.kind === 'fire') expect(fired.measurement.pct).toBeCloseTo(22, 6)
  })

  it('sudden drain: a drop of 50 % or more fires at once', () => {
    const steps = runSeries([reading(0, 100), reading(0, 100), reading(0, 30)], liquidityRule({ thresholdPct: 30 }))
    expect(kinds(steps)).toEqual(['unknown', 'clear', 'fire'])
    const fired = steps[2]?.decision
    expect(fired).toMatchObject({ kind: 'fire', measurement: { minutes: 1 } })
    if (fired?.kind === 'fire') expect(fired.measurement.pct).toBeCloseTo(70, 6)
  })

  it('recovery: a candidate that does not hold on the next sample never fires', () => {
    const steps = runSeries(
      [reading(0, 100), reading(0, 70), reading(0, 98), reading(0, 99)],
      liquidityRule({ thresholdPct: 25 }),
    )
    expect(kinds(steps)).toEqual(['unknown', 'pending', 'clear', 'clear'])
  })

  it('missing data: an unknown pool is never read as zero and changes no state', () => {
    const steps = runSeries([reading(0, 100), null, reading(0, 100), null, null], liquidityRule({ pendingSince: null }))
    expect(kinds(steps)).toEqual(['unknown', 'unknown', 'clear', 'unknown', 'unknown'])
    // One of two pools missing makes the whole token unknown, even when the other drained.
    const history = [reading(T0, 100)]
    const decision = evaluateRule(
      MINT,
      liquidityRule(),
      [pool(reading(T0 + 60, 10), history, 'a'), pool(null, history, 'b')],
      T0 + 60,
    )
    expect(decision.kind).toBe('unknown')
  })

  it('SOL price move: a falling SOL price alone does not fire, a real outflow during it does', () => {
    // SOL falls 40 % while the pool keeps its 100 SOL: the USD value falls 40 %, the liquidity does not.
    const priceOnly = runSeries(
      [reading(0, 100, 200), reading(0, 100, 160), reading(0, 100, 120)],
      liquidityRule({ thresholdPct: 20 }),
    )
    expect(kinds(priceOnly)).toEqual(['unknown', 'clear', 'clear'])
    // The same price move with 60 % of the SOL withdrawn fires, measured in SOL units.
    const drained = runSeries(
      [reading(0, 100, 200), reading(0, 100, 160), reading(0, 40, 120)],
      liquidityRule({ thresholdPct: 20 }),
    )
    expect(kinds(drained)).toEqual(['unknown', 'clear', 'fire'])
    const fired = drained[2]?.decision
    if (fired?.kind === 'fire') expect(fired.measurement.pct).toBeCloseTo(60, 6)
  })

  it('compares with the highest point inside the window, not the oldest', () => {
    const history = [reading(T0, 80), reading(T0 + 300, 100), reading(T0 + 600, 90)]
    const drop = liquidityDrop([pool(reading(T0 + 900, 70), history)], T0 + 900, 15)
    expect(drop?.pct).toBeCloseTo(30, 6)
    expect(drop?.sinceTs).toBe(T0 + 300)
    // A peak older than the window no longer counts; the value carried into the window's start does.
    const later = liquidityDrop([pool(reading(T0 + 1500, 70), history)], T0 + 1500, 5)
    expect(later?.pct).toBeCloseTo((20 / 90) * 100, 6)
  })

  it('sums several pools and has no answer without any stored sample', () => {
    const a = [reading(T0, 60)]
    const b = [reading(T0, 40)]
    const drop = liquidityDrop([pool(reading(T0 + 60, 30), a, 'a'), pool(reading(T0 + 60, 40), b, 'b')], T0 + 60, 5)
    expect(drop?.pct).toBeCloseTo(30, 6)
    expect(liquidityDrop([pool(reading(T0, 50), [])], T0, 5)).toBeNull()
  })

  it('a stale candidate (missed runs) starts over instead of confirming', () => {
    const history = [reading(T0, 100)]
    const now = T0 + 600
    const stale = evaluateRule(
      MINT,
      liquidityRule({ pendingSince: now - CONFIRM_MAX_GAP_SECONDS - 1 }),
      [pool(reading(now, 70), history)],
      now,
    )
    expect(stale.kind).toBe('pending')
    const fresh = evaluateRule(MINT, liquidityRule({ pendingSince: now - 60 }), [pool(reading(now, 70), history)], now)
    expect(fresh.kind).toBe('fire')
  })
})

describe('quiet times', () => {
  const history = [reading(T0, 100)]
  const drained = [pool(reading(T0 + 60, 10), history)]

  it('stays quiet while snoozed and for 30 minutes after firing', () => {
    expect(evaluateRule(MINT, liquidityRule({ snoozedUntil: T0 + 120 }), drained, T0 + 60).kind).toBe('quiet')
    expect(evaluateRule(MINT, liquidityRule({ snoozedUntil: T0 + 60 }), drained, T0 + 60).kind).toBe('fire')
    expect(evaluateRule(MINT, liquidityRule({ lastFiredAt: T0 + 61 - DEBOUNCE_SECONDS }), drained, T0 + 60).kind).toBe(
      'quiet',
    )
    expect(evaluateRule(MINT, liquidityRule({ lastFiredAt: T0 + 60 - DEBOUNCE_SECONDS }), drained, T0 + 60).kind).toBe(
      'fire',
    )
  })
})

describe('one fall, one alarm, also with a 60-minute window', () => {
  const count = (steps: Step[]) => steps.filter((s) => s.decision.kind === 'fire').map((s) => s.minute)

  it('liquidity: the old peak inside the window does not ring again when the debounce ends', () => {
    // 40 % leaves at minute 2 and nothing changes for the next 40 minutes.
    const readings = Array.from({ length: 42 }, (_, i) => reading(0, i < 2 ? 100 : 60))
    expect(count(runSeries(readings, liquidityRule({ thresholdPct: 20, windowMin: 60 })))).toEqual([3])
  })

  it('liquidity: a further fall after the first alarm rings again, measured from the level left after it', () => {
    const readings = Array.from({ length: 42 }, (_, i) => reading(0, i < 2 ? 100 : i < 36 ? 60 : 20))
    const steps = runSeries(readings, liquidityRule({ thresholdPct: 20, windowMin: 60 }))
    expect(count(steps)).toEqual([3, 36])
    const second = steps[36]?.decision
    if (second?.kind === 'fire') expect(second.measurement.pct).toBeCloseTo(66.67, 1)
  })

  it('price: the same fall is not reported again after the debounce', () => {
    // A 60-minute price rule needs an hour of stored prices first; the fall comes at minute 62.
    const readings = Array.from({ length: 110 }, (_, i) => reading(0, 100, SOL, i < 62 ? 1 : 0.6))
    const rule = liquidityRule({ type: 'price_drop', thresholdPct: 30, windowMin: 60 })
    expect(count(runSeries(readings, rule))).toEqual([62])
  })
})

describe('price_drop', () => {
  const rule = liquidityRule({ type: 'price_drop', thresholdPct: 30, windowMin: 15 })

  it('compares the price now with the highest stored price in the window', () => {
    const history = [reading(T0, 100, SOL, 1), reading(T0 + 300, 100, SOL, 1.5), reading(T0 + 600, 100, SOL, 1.2)]
    const decision = evaluateRule(MINT, rule, [pool(reading(T0 + 900, 100, SOL, 0.9), history)], T0 + 900)
    expect(decision).toMatchObject({ kind: 'fire', measurement: { type: 'price_drop', minutes: 5 } })
    if (decision.kind === 'fire') expect(decision.measurement.pct).toBeCloseTo(40, 6)
  })

  it("falls back to the pool's own change while samples do not reach the window's start", () => {
    const history = [reading(T0 + 600, 100, SOL, 1)]
    const p: WatchedPool = {
      ...pool(reading(T0 + 900, 100, SOL, 0.9), history),
      priceChanges: { m5: -5, m15: -35, h1: -50 },
    }
    expect(priceDrop([p], T0 + 900, 15)).toEqual({ pct: 35, sinceTs: null })
    // A 5-minute window is already covered by the stored sample: no fallback.
    const covered = priceDrop([p], T0 + 900, 5)
    expect(covered?.pct).toBeCloseTo(10, 6)
    expect(covered?.sinceTs).toBe(T0 + 600)
    expect(evaluateRule(MINT, rule, [p], T0 + 900)).toMatchObject({ kind: 'fire', measurement: { minutes: 15 } })
    const unknown = { ...p, priceChanges: { m5: null, m15: null, h1: null } }
    expect(evaluateRule(MINT, rule, [unknown], T0 + 900).kind).toBe('unknown')
  })

  it('uses the pool a seller would mostly sell into', () => {
    const small = pool(reading(T0 + 60, 1, SOL, 0.1), [reading(T0 - 600, 1, SOL, 1)], 'small')
    const big = pool(reading(T0 + 60, 100, SOL, 1), [reading(T0 - 600, 100, SOL, 1)], 'big')
    expect(priceDrop([small, big], T0 + 60, 5)?.pct).toBe(0)
  })
})

describe('exit_gap', () => {
  // A position of 1,000,000 tokens at $0.01 is $10,000 on paper.
  const rule = liquidityRule({ type: 'exit_gap', thresholdPct: 50, balance: 1_000_000 })

  it('fires when the gap crosses the threshold upward, not while it stays above', () => {
    // Token side $20,000 → gap about 33.5 %; $5,000 → gap about 66.8 %.
    const before = [reading(T0, 100, SOL, 0.01, 20_000)]
    const crossed = [pool(reading(T0 + 60, 25, SOL, 0.01, 5_000), before)]
    const gap = exitGapChange(MINT, crossed, 1_000_000)
    expect(gap?.before).toBeCloseTo(33.53, 1)
    expect(gap?.now).toBeCloseTo(66.78, 1)
    expect(evaluateRule(MINT, rule, crossed, T0 + 60)).toMatchObject({ kind: 'fire', measurement: { minutes: null } })

    const stillAbove = [pool(reading(T0 + 120, 24, SOL, 0.01, 4_800), [reading(T0 + 60, 25, SOL, 0.01, 5_000)])]
    expect(evaluateRule(MINT, rule, stillAbove, T0 + 120).kind).toBe('clear')
  })

  it('needs a position and a previous state', () => {
    const crossed = [pool(reading(T0 + 60, 25, SOL, 0.01, 5_000), [reading(T0, 100, SOL, 0.01, 20_000)])]
    expect(evaluateRule(MINT, { ...rule, balance: null }, crossed, T0 + 60).kind).toBe('unknown')
    expect(evaluateRule(MINT, { ...rule, balance: 0 }, crossed, T0 + 60).kind).toBe('unknown')
    expect(evaluateRule(MINT, rule, [pool(reading(T0, 25, SOL, 0.01, 5_000), [])], T0).kind).toBe('unknown')
  })

  it('values the position for the alarm', () => {
    const pools = [pool(reading(T0, 25, SOL, 0.01, 5_000), [])]
    const values = positionValues(MINT, pools, 1_000_000)
    expect(values.paperValueUsd).toBeCloseTo(10_000, 6)
    expect(values.exitValueUsd).toBeCloseTo(((10_000 * 5_000) / 15_000) * 0.997, 6)
    expect(positionValues(MINT, [pool(null, [])], 1_000_000)).toEqual({ paperValueUsd: null, exitValueUsd: null })
  })
})

describe('stored samples', () => {
  it('writes only changes above 0.1 %, carries values forward and keeps an hourly series', () => {
    let s: PoolSeries & { changed?: boolean } = { minute: [], hourly: [] }
    s = appendSample(s, reading(T0, 100))
    expect(s.changed).toBe(true)
    expect(s.minute).toHaveLength(1)
    expect(s.hourly).toHaveLength(1)
    s = appendSample(s, reading(T0 + 60, 100.05))
    expect(s.changed).toBe(false)
    s = appendSample(s, reading(T0 + 120, 100.2))
    expect(s.changed).toBe(true)
    expect(s.minute.map((x) => x.ts)).toEqual([T0, T0 + 120])
    expect(s.hourly).toHaveLength(1)
    s = appendSample(s, reading(T0 + 3600, 100.2))
    expect(s.changed).toBe(true)
    expect(s.minute).toHaveLength(2)
    expect(s.hourly.map((x) => x.ts)).toEqual([T0, T0 + 3600])
  })

  it('keeps the last hour, at most 60 samples, plus the value at its start', () => {
    const many = Array.from({ length: 90 }, (_, i) => reading(T0 + i * 60, i + 1))
    const kept = pruneMinuteSamples(many, T0 + 89 * 60)
    // 60 samples inside the hour and, on top of them, the one that holds the value at its start.
    expect(kept).toHaveLength(61)
    expect(kept[0]?.ts).toBe(T0 + 29 * 60)
    expect(kept.at(-1)?.ts).toBe(T0 + 89 * 60)
    const sparse = [reading(T0, 1), reading(T0 + 3000, 2), reading(T0 + 7000, 3)]
    expect(pruneMinuteSamples(sparse, T0 + 7200).map((x) => x.ts)).toEqual([T0 + 3000, T0 + 7000])
  })
})

describe('simulation and alarm text', () => {
  it('builds a drain and a constant-product dump', () => {
    const last = reading(T0, 100, SOL, 1, 20_000)
    expect(simulatedSample(last, 'drain', 60, T0 + 5)).toEqual({
      ts: T0 + 5,
      quoteBalance: 40,
      quoteUsd: 8_000,
      priceUsd: 1,
      tokenSideUsd: 8_000,
    })
    const dump = simulatedSample(last, 'dump', 75, T0 + 5)
    expect(dump.priceUsd).toBeCloseTo(0.25, 9)
    expect(dump.quoteBalance).toBeCloseTo(50, 9)
    expect(dump.tokenSideUsd).toBeCloseTo(10_000, 9)
  })

  it('writes plain sentences and labels simulated alarms', () => {
    const text = alarmText({
      symbol: 'WIF',
      measurement: { type: 'liquidity_drop', pct: 34.4, minutes: 6 },
      paperValueUsd: 1900,
      exitValueUsd: 1240.5,
      simulated: false,
    })
    expect(text).toEqual({
      headline: 'Liquidity fell 34% in 6 minutes',
      speech: 'Warning. Liquidity for WIF fell 34 percent in 6 minutes.',
      title: 'WIF: liquidity fell 34% in 6 minutes',
      message: 'Exit value is now about $1,241 (paper $1,900).',
    })
    const simulated = alarmText({
      symbol: 'BONK',
      measurement: { type: 'exit_gap', pct: 62, minutes: null },
      paperValueUsd: null,
      exitValueUsd: null,
      simulated: true,
    })
    expect(simulated.headline).toBe('Simulated: exit value is now 62% below paper')
    expect(simulated.title).toBe('Simulated: BONK exit value is now 62% below paper')
    expect(simulated.speech.startsWith('This is a simulated alarm. ')).toBe(true)
    expect(simulated.message).toBe('Open Exit to see what your position would fetch now.')
    expect(
      alarmText({
        ...simulated,
        symbol: 'X',
        measurement: { type: 'price_drop', pct: 40, minutes: 1 },
        paperValueUsd: null,
        exitValueUsd: null,
        simulated: false,
      }).headline,
    ).toBe('Price fell 40% in 1 minute')
    expect([formatUsd(12.345), formatUsd(0.0012345)]).toEqual(['$12.35', '$0.001235'])
  })
})
