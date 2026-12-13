import type { AlarmEvent, AlarmRule } from '@/lib/api/contract'
import { fixtureAlarmEvent, fixtureAlarmEvents, fixtureAlarmRules, fixtureSlots } from '@/lib/fixtures/alarms'
import { isReadOnly, useViewMode } from '@/lib/view-mode'

export type Alarms = {
  rules: AlarmRule[]
  events: AlarmEvent[]
  slots: { used: number; limit: number }
}

const none: Alarms = { rules: [], events: [], slots: { used: 0, limit: fixtureSlots.limit } }
const fixtures: Alarms = { rules: fixtureAlarmRules, events: fixtureAlarmEvents, slots: fixtureSlots }

/**
 * Armed rules and fired alarms of the signed-in wallet. Fixture data until `GET /alarms` exists (Phase 4.2);
 * read-only modes have no alarms, because alarms belong to an owner.
 */
export function useAlarms(): Alarms {
  const mode = useViewMode()
  return isReadOnly(mode) ? none : fixtures
}

/** The rule armed for one token, if any. */
export function useAlarmRule(mint: string): AlarmRule | undefined {
  return useAlarms().rules.find((rule) => rule.mint === mint)
}

/** One fired alarm, for the full-screen alarm route. Known in every mode: a test alarm needs no owner. */
export function useAlarmEvent(eventId: string): AlarmEvent | undefined {
  return fixtureAlarmEvent(eventId)
}
