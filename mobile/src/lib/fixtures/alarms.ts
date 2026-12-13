import type { AlarmEvent, AlarmRule } from '@/lib/api/contract'

import { fixtureLoadedAt } from './portfolio'

// Alarm fixtures for the app shell (Phase 1.3), shaped like `GET /alarms` and `GET /alarms/history`
// (DATA.md §6). Every event is marked `simulated`, because none of them happened.

const MINUTE = 60_000

export const fixtureSlots = { used: 2, limit: 3 }

export const fixtureAlarmRules: AlarmRule[] = [
  {
    id: 'rule-moodeng-liquidity',
    mint: 'ED5nyyWEzpPPiWimP8vYm7sD7TD3LAt3Q3gRTWHzPJBY',
    symbol: 'MOODENG',
    type: 'liquidity_drop',
    thresholdPct: 30,
    windowMin: 15,
    level: 'alarm',
    enabled: true,
    snoozedUntil: null,
  },
  {
    id: 'rule-wif-gap',
    mint: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',
    symbol: 'WIF',
    type: 'exit_gap',
    thresholdPct: 15,
    windowMin: 60,
    level: 'push',
    enabled: true,
    snoozedUntil: null,
  },
]

export const fixtureAlarmEvents: AlarmEvent[] = [
  {
    id: 'event-moodeng-1',
    ruleId: 'rule-moodeng-liquidity',
    mint: 'ED5nyyWEzpPPiWimP8vYm7sD7TD3LAt3Q3gRTWHzPJBY',
    symbol: 'MOODENG',
    headline: 'Liquidity fell 34 % in 6 minutes',
    speech: 'Warning. Liquidity for MOODENG fell 34 percent in 6 minutes.',
    paperValueUsd: 4160,
    exitValueUsd: 3010,
    level: 'alarm',
    simulated: true,
    firedAt: new Date(fixtureLoadedAt - 42 * MINUTE).toISOString(),
  },
  {
    id: 'event-wif-1',
    ruleId: 'rule-wif-gap',
    mint: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',
    symbol: 'WIF',
    headline: 'Exit gap rose above 15 %',
    speech: 'Exit gap for WIF rose above 15 percent.',
    paperValueUsd: 3710.92,
    exitValueUsd: 3120,
    level: 'push',
    simulated: true,
    firedAt: new Date(fixtureLoadedAt - 26 * 60 * MINUTE).toISOString(),
  },
]

export function fixtureAlarmEvent(eventId: string): AlarmEvent | undefined {
  return fixtureAlarmEvents.find((event) => event.id === eventId)
}

export function fixtureRuleForMint(mint: string): AlarmRule | undefined {
  return fixtureAlarmRules.find((rule) => rule.mint === mint)
}
