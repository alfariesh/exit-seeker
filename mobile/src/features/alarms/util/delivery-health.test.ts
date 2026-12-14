import { describe, expect, it } from 'vitest'

import type { DeliveryHealth } from './delivery-health'
import { deliveryRows, thingsToFix } from './delivery-health'

const healthy: DeliveryHealth = {
  notifications: true,
  ringChannel: 'ok',
  alarmChannel: 'ok',
  ringChannelBypassesDnd: true,
  dndAllowsAlarms: true,
  fullScreen: true,
  batteryUnrestricted: true,
  manufacturer: 'samsung',
  sdk: 37,
}

describe('deliveryRows', () => {
  it('has nothing to fix on a phone set up for alarms', () => {
    const rows = deliveryRows(healthy)
    expect(rows.map((row) => row.key)).toEqual(['notifications', 'channel', 'fullScreen', 'dnd', 'battery'])
    expect(thingsToFix(rows)).toBe(0)
    expect(rows.every((row) => row.fix === null)).toBe(true)
  })

  it('points every failing setting at the screen that fixes it', () => {
    const rows = deliveryRows({
      ...healthy,
      notifications: false,
      fullScreen: false,
      ringChannelBypassesDnd: false,
      dndAllowsAlarms: false,
      batteryUnrestricted: false,
    })
    expect(thingsToFix(rows)).toBe(4)
    const fix = Object.fromEntries(rows.map((row) => [row.key, row.fix]))
    expect(fix.notifications).toEqual({ target: 'permission', channelId: null })
    expect(fix.fullScreen).toEqual({ target: 'fullScreen', channelId: null })
    expect(fix.dnd).toEqual({ target: 'dnd', channelId: null })
    expect(fix.battery).toEqual({ target: 'battery', channelId: null })
  })

  it('counts Do Not Disturb as fine when it lets alarms through, even without the channel override', () => {
    const row = deliveryRows({ ...healthy, ringChannelBypassesDnd: false, dndAllowsAlarms: true })[3]
    expect(row).toMatchObject({ key: 'dnd', status: 'ok', reason: 'alarms', fix: null })
  })

  it('checks the full-screen channel first, then the baseline channel', () => {
    const ring = deliveryRows({ ...healthy, ringChannel: 'quiet', alarmChannel: 'blocked' })[1]
    expect(ring).toMatchObject({
      status: 'fix',
      reason: 'quiet',
      fix: { target: 'channel', channelId: 'exit_alarm_ring_v1' },
    })
    const baseline = deliveryRows({ ...healthy, alarmChannel: 'blocked' })[1]
    expect(baseline).toMatchObject({ status: 'fix', reason: 'blocked', fix: { channelId: 'exit_alarm_v1' } })
  })

  it('sends a channel that does not exist yet to the app notification page', () => {
    const row = deliveryRows({ ...healthy, ringChannel: 'missing' })[1]
    expect(row).toMatchObject({ status: 'fix', reason: 'missing', fix: { target: 'notifications' } })
  })

  it('adds a hand check for Autostart on MIUI phones, not counted as a fix', () => {
    const rows = deliveryRows({ ...healthy, manufacturer: 'xiaomi' })
    expect(rows.at(-1)).toMatchObject({ key: 'autostart', status: 'check', fix: { target: 'app' } })
    expect(thingsToFix(rows)).toBe(0)
  })
})
