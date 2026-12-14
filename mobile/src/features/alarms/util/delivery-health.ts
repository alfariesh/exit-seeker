import { z } from 'zod'

import { ALARM_CHANNEL_ID, RING_CHANNEL_ID } from './ringing-alarm'

// The delivery health check (ARCHITECTURE.md §7): what the phone's settings say about whether an alarm reaches the
// owner, turned into rows with one fix each. The module reads the settings; this file only decides.

const channelStateSchema = z.enum(['ok', 'quiet', 'blocked', 'missing'])
export type ChannelState = z.infer<typeof channelStateSchema>

export const deliveryHealthSchema = z.object({
  notifications: z.boolean(),
  ringChannel: channelStateSchema,
  alarmChannel: channelStateSchema,
  ringChannelBypassesDnd: z.boolean(),
  dndAllowsAlarms: z.boolean(),
  fullScreen: z.boolean(),
  batteryUnrestricted: z.boolean(),
  manufacturer: z.string(),
  sdk: z.number(),
})
export type DeliveryHealth = z.infer<typeof deliveryHealthSchema>

/** The system screen that fixes a row; `permission` is the app's own notification prompt. */
export type DeliveryFixTarget = 'permission' | 'notifications' | 'channel' | 'fullScreen' | 'dnd' | 'battery' | 'app'

export type DeliveryRowKey = 'notifications' | 'channel' | 'fullScreen' | 'dnd' | 'battery' | 'autostart'

export type DeliveryRow = {
  key: DeliveryRowKey
  /** `fix`: something stops or weakens alarms; `check`: the phone cannot tell us, the owner checks by hand. */
  status: 'ok' | 'fix' | 'check'
  /** Which reason applies, for the row's description. */
  reason: string
  fix: { target: DeliveryFixTarget; channelId: string | null } | null
}

// Skins that stop background apps unless the user allows "Autostart"; Android has no way to read that switch.
const AUTOSTART_SKINS = ['xiaomi', 'redmi', 'poco']

function channelRow(health: DeliveryHealth): DeliveryRow {
  // The full-screen alarm rings on its channel; the baseline channel is the fallback, so both must be on.
  const failing = (
    [
      [RING_CHANNEL_ID, health.ringChannel],
      [ALARM_CHANNEL_ID, health.alarmChannel],
    ] as const
  ).find(([, state]) => state !== 'ok')
  if (!failing) return { key: 'channel', status: 'ok', reason: 'ok', fix: null }
  const [channelId, state] = failing
  // A missing channel is made when Exit starts; the app's notification page is the most that helps meanwhile.
  if (state === 'missing')
    return { key: 'channel', status: 'fix', reason: 'missing', fix: { target: 'notifications', channelId: null } }
  return { key: 'channel', status: 'fix', reason: state, fix: { target: 'channel', channelId } }
}

// The alarm rings through Do Not Disturb when its channel may override it, or when Do Not Disturb lets alarms
// through (the alarm is in the alarm category and plays on the alarm stream). Samsung's channel page has no override
// switch, so the fix is the Do Not Disturb page, where alarms are allowed.
function dndRow(health: DeliveryHealth): DeliveryRow {
  if (health.ringChannelBypassesDnd) return { key: 'dnd', status: 'ok', reason: 'bypass', fix: null }
  if (health.dndAllowsAlarms) return { key: 'dnd', status: 'ok', reason: 'alarms', fix: null }
  return { key: 'dnd', status: 'fix', reason: 'off', fix: { target: 'dnd', channelId: null } }
}

export function deliveryRows(health: DeliveryHealth): DeliveryRow[] {
  const rows: DeliveryRow[] = [
    health.notifications
      ? { key: 'notifications', status: 'ok', reason: 'ok', fix: null }
      : { key: 'notifications', status: 'fix', reason: 'off', fix: { target: 'permission', channelId: null } },
    channelRow(health),
    health.fullScreen
      ? { key: 'fullScreen', status: 'ok', reason: 'ok', fix: null }
      : { key: 'fullScreen', status: 'fix', reason: 'off', fix: { target: 'fullScreen', channelId: null } },
    dndRow(health),
    health.batteryUnrestricted
      ? { key: 'battery', status: 'ok', reason: 'ok', fix: null }
      : { key: 'battery', status: 'fix', reason: 'off', fix: { target: 'battery', channelId: null } },
  ]
  if (AUTOSTART_SKINS.includes(health.manufacturer)) {
    rows.push({ key: 'autostart', status: 'check', reason: 'check', fix: { target: 'app', channelId: null } })
  }
  return rows
}

/** How many rows need a fix (the "2 things to fix" of DESIGN.md §6.6). */
export function thingsToFix(rows: DeliveryRow[]): number {
  return rows.filter((row) => row.status === 'fix').length
}
