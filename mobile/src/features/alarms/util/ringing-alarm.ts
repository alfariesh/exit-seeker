import { z } from 'zod'

import { alarmLevelSchema, pushBodySchema } from '@/lib/api/contract'
import type { PushBody } from '@/lib/api/contract'
import type { ViewMode } from '@/lib/view-mode'

// Notification plumbing ids (ARCHITECTURE.md §7). The channel and category ids must match what the backend puts in
// the push (`api/src/config/constants.ts`). A channel's sound and importance are fixed once Android has created it,
// so changing them means a new id.
export const ALARM_CHANNEL_ID = 'exit_alarm_v1'
// The full-screen alarm's channel (Phase 4.5), created by `modules/exit-alarm`: no sound of its own, the module plays
// the tone and the speech. `exit_alarm_v1` stays for the baseline alarm.
export const RING_CHANNEL_ID = 'exit_alarm_ring_v1'
export const PUSH_CHANNEL_ID = 'exit_push_v1'
export const STATUS_CHANNEL_ID = 'exit_status_v1'
export const ALARM_CATEGORY_ID = 'exit_alarm'
export const ALARM_SOUND = 'alarm.wav'

export const ALARM_ACTION = { exitNow: 'EXIT_NOW', snooze: 'SNOOZE', dismiss: 'DISMISS' } as const
// What expo-notifications reports for a tap on the notification itself (`Notifications.DEFAULT_ACTION_IDENTIFIER`).
export const DEFAULT_ACTION = 'expo.modules.notifications.actions.DEFAULT'

/** One alarm as it reached this phone, from a push or from the local test. Kept so the alarm screen can show it. */
export const ringingAlarmSchema = z.object({
  eventId: z.string(),
  // The rule that fired, so Snooze can pause it on the server. Null for a test; alarms kept before 4.4 have none.
  ruleId: z.string().nullable().default(null),
  // The id of the notification in the tray, so the alarm screen can take it away (and with it the sound).
  notificationId: z.string().nullable(),
  type: z.enum(['alarm', 'test']),
  level: alarmLevelSchema,
  headline: z.string(),
  message: z.string(),
  mint: z.string().nullable(),
  symbol: z.string().nullable(),
  paperValueUsd: z.number().nullable(),
  exitValueUsd: z.number().nullable(),
  simulated: z.boolean(),
  firedAt: z.string(),
})
export type RingingAlarm = z.infer<typeof ringingAlarmSchema>

/** The fields of a notification this file reads; the same for a push and for a local notification. */
export type NotificationLike = {
  identifier: string
  title: string | null
  body: string | null
  data: unknown
}

/**
 * The alarm a notification carries, or null when it is not one of ours. A push carries `title` and `message` at
 * the top level and our fields as the JSON `body`, which expo-notifications hands over as `data` (DATA.md §7);
 * the local test puts the same fields in `data` directly.
 */
export function ringingAlarmFrom(notification: NotificationLike): RingingAlarm | null {
  const parsed = pushBodySchema.safeParse(notification.data)
  if (!parsed.success) return null
  const body: PushBody = parsed.data
  return {
    eventId: body.eventId,
    ruleId: body.ruleId ?? null,
    notificationId: notification.identifier,
    type: body.type,
    level: body.level,
    headline: notification.title ?? '',
    message: notification.body ?? '',
    mint: body.mint,
    symbol: body.symbol,
    paperValueUsd: body.paperValueUsd,
    exitValueUsd: body.exitValueUsd,
    simulated: body.simulated,
    firedAt: body.firedAt,
  }
}

/**
 * The data of a notification as the background task receives it. That payload is the raw native bundle: a push's
 * fields arrive as the JSON string `dataString` instead of the parsed `data` the listeners get (expo-notifications
 * 58.1 `NotificationSerializer`). Unreadable JSON is no data.
 */
export function taskNotificationData(content: { data?: unknown; dataString?: unknown }): unknown {
  if (content.data !== undefined && content.data !== null) return content.data
  if (typeof content.dataString !== 'string') return null
  try {
    return JSON.parse(content.dataString)
  } catch {
    return null
  }
}

export type AlarmRoute =
  | { pathname: '/alarm/[eventId]'; params: { eventId: string } }
  | { pathname: '/exit/[mint]'; params: { mint: string } }
  | { pathname: '/token/[mint]'; params: { mint: string } }

/**
 * Where a tap on an alarm notification leads. "Exit now" opens the Exit screen for the token (100 % is its default)
 * when the wallet on screen is the owner's; a read-only wallet cannot sell, so it opens the token instead. An alarm
 * without a token (a test before any rule is armed) and a tap on the notification itself open the alarm screen.
 * Snooze and Dismiss open nothing. Without a wallet on screen no alarm route exists, so nothing opens.
 */
export function routeForAction(action: string, alarm: RingingAlarm, mode: ViewMode | null): AlarmRoute | null {
  if (mode === null) return null
  const ringing: AlarmRoute = { pathname: '/alarm/[eventId]', params: { eventId: alarm.eventId } }
  if (action === DEFAULT_ACTION) return ringing
  if (action !== ALARM_ACTION.exitNow) return null
  if (alarm.mint === null) return ringing
  if (mode.kind === 'owner') return { pathname: '/exit/[mint]', params: { mint: alarm.mint } }
  return { pathname: '/token/[mint]', params: { mint: alarm.mint } }
}

/** Newest first, one entry per event, at most `limit` entries. */
export function rememberAlarm(list: RingingAlarm[], alarm: RingingAlarm, limit: number): RingingAlarm[] {
  return [alarm, ...list.filter((item) => item.eventId !== alarm.eventId)].slice(0, limit)
}
