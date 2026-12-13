import { describe, expect, it } from 'vitest'

import { alarmEventSchema, alarmRuleSchema, portfolioSchema } from '@/lib/api/contract'

import { fixtureAlarmEvents, fixtureAlarmRules } from './alarms'
import { fixtureEmptyPortfolio, fixturePortfolio, FIXTURE_SAMPLE_WALLET } from './portfolio'
import { fixtureEmptyToken, fixtureToken } from './tokens'
import { looksLikeSolanaAddress } from '../solana-address'

// The shell's fixtures must have the exact shape of the API contract, so the screens built on them keep working
// when live data replaces them.
describe('fixtures follow the API contract', () => {
  const portfolio = fixturePortfolio(FIXTURE_SAMPLE_WALLET.address)

  it('portfolio parses, unchanged, with the contract schema', () => {
    expect(portfolioSchema.strict().parse(portfolio)).toEqual(portfolio)
    const empty = fixtureEmptyPortfolio(FIXTURE_SAMPLE_WALLET.address)
    expect(portfolioSchema.strict().parse(empty)).toEqual(empty)
  })

  it('totals are the sums of the priced holdings, as the backend sends them', () => {
    const paper = portfolio.holdings.reduce((sum, holding) => sum + (holding.paperValueUsd ?? 0), 0)
    const exit = portfolio.holdings.reduce((sum, holding) => sum + (holding.exitValueUsd ?? 0), 0)
    expect(portfolio.paperTotalUsd).toBeCloseTo(paper, 2)
    expect(portfolio.exitTotalUsd).toBeCloseTo(exit, 2)
    expect(portfolio.gapUsd).toBeCloseTo(paper - exit, 2)
  })

  it('covers every grade', () => {
    const grades = new Set(portfolio.holdings.map((holding) => holding.grade))
    expect(grades).toEqual(new Set(['liquid', 'thin', 'tight', 'trapped', 'no_exit', 'unpriced']))
  })

  it('uses addresses that pass the address check', () => {
    expect(looksLikeSolanaAddress(FIXTURE_SAMPLE_WALLET.address)).toBe(true)
    for (const holding of portfolio.holdings) expect(looksLikeSolanaAddress(holding.mint)).toBe(true)
  })

  it('alarm rules and events parse with the contract schemas', () => {
    for (const rule of fixtureAlarmRules) expect(alarmRuleSchema.strict().parse(rule)).toEqual(rule)
    for (const event of fixtureAlarmEvents) {
      expect(alarmEventSchema.strict().parse(event)).toEqual(event)
      expect(event.simulated).toBe(true)
    }
  })

  it('has a token detail for every holding, and an empty variant', () => {
    for (const holding of portfolio.holdings) {
      const token = fixtureToken(holding.mint)
      expect(token?.symbol).toBe(holding.symbol)
      expect(token?.grade).toBe(holding.grade)
      expect(fixtureEmptyToken(holding.mint)?.signals).toEqual([])
    }
    expect(fixtureToken('unknown')).toBeUndefined()
  })
})
