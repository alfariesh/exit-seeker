import { describe, expect, it } from 'vitest'

import type { ViewMode } from '@/lib/view-mode'
import type { RingingAlarm } from './ringing-alarm'
import {
  ALARM_ACTION,
  DEFAULT_ACTION,
  rememberAlarm,
  ringingAlarmFrom,
  routeForAction,
  taskNotificationData,
} from './ringing-alarm'

const MINT = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'

const body = {
  type: 'alarm',
  eventId: 'event-1',
  ruleId: 'rule-1',
  level: 'alarm',
  mint: MINT,
  symbol: 'BONK',
  speech: 'Warning. Liquidity for BONK fell 34 percent in 6 minutes.',
  paperValueUsd: 1900,
  exitValueUsd: 1240,
  firedAt: '2026-12-14T03:12:09Z',
  simulated: false,
}

function alarm(overrides: Partial<RingingAlarm> = {}): RingingAlarm {
  const parsed = ringingAlarmFrom({ identifier: 'n-1', title: 'BONK: liquidity fell', body: 'Exit value', data: body })
  if (!parsed) throw new Error('fixture does not parse')
  return { ...parsed, ...overrides }
}

const owner: ViewMode = { kind: 'owner', address: 'owner-address' }
const sample: ViewMode = { kind: 'sample', address: 'sample-address', label: 'Sample A' }

describe('ringingAlarmFrom', () => {
  it('reads a push: title and message from the notification, our fields from its data', () => {
    expect(alarm()).toEqual({
      eventId: 'event-1',
      ruleId: 'rule-1',
      notificationId: 'n-1',
      type: 'alarm',
      level: 'alarm',
      headline: 'BONK: liquidity fell',
      message: 'Exit value',
      mint: MINT,
      symbol: 'BONK',
      paperValueUsd: 1900,
      exitValueUsd: 1240,
      simulated: false,
      firedAt: '2026-12-14T03:12:09Z',
    })
  })

  it('reads a test alarm without a token', () => {
    const parsed = ringingAlarmFrom({
      identifier: 'n-2',
      title: 'Test alarm',
      body: null,
      data: { ...body, type: 'test', mint: null, symbol: null, paperValueUsd: null, exitValueUsd: null },
    })
    expect(parsed?.type).toBe('test')
    expect(parsed?.mint).toBeNull()
    expect(parsed?.message).toBe('')
  })

  it('reads a push sent before rules travelled with it as having no rule', () => {
    const { ruleId: _omitted, ...older } = body
    expect(ringingAlarmFrom({ identifier: 'n-3', title: 'BONK', body: null, data: older })?.ruleId).toBeNull()
  })

  it('ignores notifications that are not ours', () => {
    expect(ringingAlarmFrom({ identifier: 'n', title: 'Hi', body: 'x', data: {} })).toBeNull()
    expect(ringingAlarmFrom({ identifier: 'n', title: 'Hi', body: 'x', data: null })).toBeNull()
    expect(ringingAlarmFrom({ identifier: 'n', title: 'Hi', body: 'x', data: { ...body, level: 'loud' } })).toBeNull()
  })
})

describe('routeForAction', () => {
  it('opens the Exit screen for the token from "Exit now" in owner mode', () => {
    expect(routeForAction(ALARM_ACTION.exitNow, alarm(), owner)).toEqual({
      pathname: '/exit/[mint]',
      params: { mint: MINT },
    })
  })

  it('opens the token instead when the wallet on screen cannot sell', () => {
    expect(routeForAction(ALARM_ACTION.exitNow, alarm(), sample)).toEqual({
      pathname: '/token/[mint]',
      params: { mint: MINT },
    })
  })

  it('opens the alarm screen for a tap on the notification, and for "Exit now" without a token', () => {
    const ringing = { pathname: '/alarm/[eventId]', params: { eventId: 'event-1' } }
    expect(routeForAction(DEFAULT_ACTION, alarm(), owner)).toEqual(ringing)
    expect(routeForAction(ALARM_ACTION.exitNow, alarm({ mint: null }), owner)).toEqual(ringing)
  })

  it('opens nothing for Snooze and Dismiss, or without a wallet on screen', () => {
    expect(routeForAction(ALARM_ACTION.snooze, alarm(), owner)).toBeNull()
    expect(routeForAction(ALARM_ACTION.dismiss, alarm(), owner)).toBeNull()
    expect(routeForAction(ALARM_ACTION.exitNow, alarm(), null)).toBeNull()
  })
})

describe('rememberAlarm', () => {
  it('keeps the newest first, once per event, up to the limit', () => {
    const a = alarm({ eventId: 'a' })
    const b = alarm({ eventId: 'b' })
    const c = alarm({ eventId: 'c' })
    expect(rememberAlarm([b, a], c, 2).map((x) => x.eventId)).toEqual(['c', 'b'])
    expect(rememberAlarm([b, a], { ...a, headline: 'new' }, 5).map((x) => [x.eventId, x.headline])).toEqual([
      ['a', 'new'],
      ['b', 'BONK: liquidity fell'],
    ])
  })
})

describe('taskNotificationData', () => {
  it('reads the JSON string the background task gets for a push', () => {
    const data = taskNotificationData({ dataString: JSON.stringify(body) })
    expect(ringingAlarmFrom({ identifier: 'n', title: 'BONK', body: null, data })?.ruleId).toBe('rule-1')
  })

  it('prefers parsed data when it is there, and gives nothing for unreadable JSON', () => {
    expect(taskNotificationData({ data: body, dataString: '{}' })).toBe(body)
    expect(taskNotificationData({ dataString: '{not json' })).toBeNull()
    expect(taskNotificationData({})).toBeNull()
  })
})
