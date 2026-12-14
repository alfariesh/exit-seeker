import { describe, expect, it } from 'vitest'

import type { AlarmRule, Holding } from '@/lib/api/contract'
import { draftChanged, draftFor, offerHoldings, ruleSettings, slotsFull, snoozedUntil } from './rule-settings'

const rule: AlarmRule = {
  id: 'r1',
  mint: 'MintA111111111111111111111111111111111111111',
  symbol: 'AAA',
  type: 'liquidity_drop',
  thresholdPct: 40,
  windowMin: 5,
  level: 'push',
  enabled: false,
  snoozedUntil: null,
}

function holding(mint: string, paperValueUsd: number | null): Holding {
  return {
    mint,
    symbol: mint.slice(0, 3),
    name: mint,
    iconUrl: null,
    decimals: 6,
    balance: '1',
    priceUsd: null,
    paperValueUsd,
    exitValueUsd: null,
    gapPct: null,
    gapUsd: null,
    grade: 'liquid',
    change24hPct: null,
  }
}

describe('draftFor', () => {
  it('starts a new liquidity rule at the product default: 25 % in 15 minutes, alarm level, on', () => {
    expect(draftFor('liquidity_drop', undefined)).toEqual({
      thresholdPct: 25,
      windowMin: 15,
      level: 'alarm',
      enabled: true,
    })
  })

  it('shows a saved rule as it is', () => {
    expect(draftFor('liquidity_drop', rule)).toEqual({ thresholdPct: 40, windowMin: 5, level: 'push', enabled: false })
  })

  it('keeps every default inside its own slider range and on a step', () => {
    for (const settings of Object.values(ruleSettings)) {
      expect(settings.thresholdPct).toBeGreaterThanOrEqual(settings.min)
      expect(settings.thresholdPct).toBeLessThanOrEqual(settings.max)
      expect((settings.thresholdPct - settings.min) % settings.step).toBe(0)
    }
  })
})

describe('draftChanged', () => {
  it('is false for the saved values and ignores the switch, which saves on its own', () => {
    expect(draftChanged('liquidity_drop', rule, { ...draftFor('liquidity_drop', rule), enabled: true })).toBe(false)
  })

  it('sees a new threshold, level or window', () => {
    const draft = draftFor('liquidity_drop', rule)
    expect(draftChanged('liquidity_drop', rule, { ...draft, thresholdPct: 45 })).toBe(true)
    expect(draftChanged('liquidity_drop', rule, { ...draft, level: 'alarm' })).toBe(true)
    expect(draftChanged('liquidity_drop', rule, { ...draft, windowMin: 60 })).toBe(true)
  })

  it('ignores the window of an exit gap rule, which has none', () => {
    const gap = { ...rule, type: 'exit_gap' as const }
    expect(draftChanged('exit_gap', gap, { ...draftFor('exit_gap', gap), windowMin: 60 })).toBe(false)
  })
})

describe('snoozedUntil', () => {
  const now = Date.parse('2026-12-14T10:00:00Z')

  it('returns a pause that is still running', () => {
    expect(snoozedUntil({ snoozedUntil: '2026-12-14T10:10:00Z' }, now)).toBe(Date.parse('2026-12-14T10:10:00Z'))
  })

  it('ignores a pause that is over, missing or unreadable', () => {
    expect(snoozedUntil({ snoozedUntil: '2026-12-14T09:59:00Z' }, now)).toBeNull()
    expect(snoozedUntil({ snoozedUntil: null }, now)).toBeNull()
    expect(snoozedUntil({ snoozedUntil: 'soon' }, now)).toBeNull()
  })
})

describe('slotsFull', () => {
  const rules = [{ mint: 'A' }, { mint: 'A' }, { mint: 'B' }, { mint: 'C' }]

  it('counts a slot per token, not per rule', () => {
    expect(slotsFull(rules, 4, 'D')).toBe(false)
    expect(slotsFull(rules, 3, 'D')).toBe(true)
  })

  it('never blocks a token that already has a rule', () => {
    expect(slotsFull(rules, 3, 'A')).toBe(false)
  })
})

describe('offerHoldings', () => {
  const sol = holding('So11111111111111111111111111111111111111112', 5000)
  const nativeSol = holding('11111111111111111111111111111111', 6000)
  const usdc = holding('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', 4000)

  it('picks the largest priced holdings, skipping the payout tokens, up to the free slots', () => {
    const list = [
      holding('small', 10),
      sol,
      nativeSol,
      holding('big', 900),
      usdc,
      holding('unpriced', null),
      holding('mid', 50),
    ]
    expect(offerHoldings(list, 3).map((h) => h.mint)).toEqual(['big', 'mid', 'small'])
    expect(offerHoldings(list, 1).map((h) => h.mint)).toEqual(['big'])
  })

  it('offers nothing without a free slot or an eligible holding', () => {
    expect(offerHoldings([holding('big', 900)], 0)).toEqual([])
    expect(offerHoldings([sol, nativeSol, usdc, holding('zero', 0)], 3)).toEqual([])
  })
})
