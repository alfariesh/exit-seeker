import { useStore } from '@nanostores/react'
import * as Notifications from 'expo-notifications'
import {
  AndroidAudioContentType,
  AndroidAudioUsage,
  AndroidImportance,
  AndroidNotificationVisibility,
} from 'expo-notifications'
import { atom } from 'nanostores'
import { AppState, Linking } from 'react-native'
import { z } from 'zod'

import type { PushBody } from '@/lib/api/contract'
import { pushBodySchema } from '@/lib/api/contract'
import { persistentAtom } from '@/lib/storage'
import { alarmsCopy } from '../alarms-copy'
import { ringNatively, setUpNativeAlarm, stopNativeAlarm } from './native-alarm'
import type { RingingAlarm } from '../util/ringing-alarm'
import {
  ALARM_ACTION,
  ALARM_CATEGORY_ID,
  ALARM_CHANNEL_ID,
  ALARM_SOUND,
  PUSH_CHANNEL_ID,
  STATUS_CHANNEL_ID,
  rememberAlarm,
  ringingAlarmFrom,
  ringingAlarmSchema,
} from '../util/ringing-alarm'

// The notification side of alarms on this phone (ARCHITECTURE.md §7). With the app closed an alarm-level push rings
// the full-screen alarm of `modules/exit-alarm` (stage 2); any other push, and an alarm that cannot start it, is shown
// by expo-notifications' Android service from its data (the baseline, stage 1). Neither needs JavaScript. This file
// sets up what both need (channels, the action buttons) and keeps the alarms that arrived for the alarm screen.

const ALARM_VIBRATION = [0, 700, 300, 700, 300, 700]

let setup: Promise<void> | null = null

/**
 * Creates the three channels and the alarm category. Runs at every start (both calls are idempotent) and before
 * asking for permission: Android 13 shows the permission prompt only once a channel exists, and a push names its
 * channel, which must exist before it arrives. A channel's sound and importance cannot change once created.
 */
export function ensureNotificationSetup(): Promise<void> {
  setup ??= createChannelsAndCategory().catch((error: unknown) => {
    setup = null
    throw error
  })
  return setup
}

async function createChannelsAndCategory() {
  await Notifications.setNotificationChannelAsync(ALARM_CHANNEL_ID, {
    name: alarmsCopy.channelAlarm,
    description: alarmsCopy.channelAlarmDescription,
    importance: AndroidImportance.MAX,
    sound: ALARM_SOUND,
    // The alarm stream, not the notification stream: it follows the alarm volume and plays when the ringer is off.
    audioAttributes: {
      usage: AndroidAudioUsage.ALARM,
      contentType: AndroidAudioContentType.SONIFICATION,
    },
    // Android ignores this from an app (the channel is created with it off); the user can turn on "Override Do
    // Not Disturb" for the channel in the phone settings, which the delivery health check (Phase 4.5) points to.
    bypassDnd: true,
    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
    enableVibrate: true,
    vibrationPattern: ALARM_VIBRATION,
  })
  await Notifications.setNotificationChannelAsync(PUSH_CHANNEL_ID, {
    name: alarmsCopy.channelPush,
    description: alarmsCopy.channelPushDescription,
    importance: AndroidImportance.HIGH,
    // No `sound` key means the phone's default notification sound ('default' is read as a missing file).
    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
  })
  await Notifications.setNotificationChannelAsync(STATUS_CHANNEL_ID, {
    name: alarmsCopy.channelStatus,
    description: alarmsCopy.channelStatusDescription,
    importance: AndroidImportance.LOW,
    sound: null,
  })
  setUpNativeAlarm()
  await Notifications.setNotificationCategoryAsync(ALARM_CATEGORY_ID, [
    {
      identifier: ALARM_ACTION.exitNow,
      buttonTitle: alarmsCopy.actionExitNow,
      options: { opensAppToForeground: true },
    },
    // These two only take the alarm away. With the app closed they run in the background task (alarm-task.ts).
    { identifier: ALARM_ACTION.snooze, buttonTitle: alarmsCopy.actionSnooze, options: { opensAppToForeground: false } },
    {
      identifier: ALARM_ACTION.dismiss,
      buttonTitle: alarmsCopy.actionDismiss,
      options: { opensAppToForeground: false },
    },
  ])
}

// --- Permission -------------------------------------------------------------------------------------------------

export type NotificationPermission = 'unknown' | 'granted' | 'undetermined' | 'denied' | 'blocked'

const $permission = atom<NotificationPermission>('unknown')

function toPermission(response: Notifications.NotificationPermissionsStatus): NotificationPermission {
  if (response.granted) return 'granted'
  if (response.status === 'undetermined') return 'undetermined'
  // Android stops showing the prompt after two refusals; only the phone settings can turn it on then.
  return response.canAskAgain ? 'denied' : 'blocked'
}

export async function refreshNotificationPermission(): Promise<NotificationPermission> {
  const next = toPermission(await Notifications.getPermissionsAsync())
  $permission.set(next)
  return next
}

/** Whether Exit may show notifications, read again whenever the app comes back to the front. */
export function useNotificationPermission(): NotificationPermission {
  return useStore($permission)
}

export function watchNotificationPermission(): () => void {
  void refreshNotificationPermission().catch(() => undefined)
  const subscription = AppState.addEventListener('change', (state) => {
    if (state === 'active') void refreshNotificationPermission().catch(() => undefined)
  })
  return () => subscription.remove()
}

/**
 * Asks for notification permission (channels first). When Android will not show the prompt any more, opens the
 * app's page in the phone settings instead. Resolves to whether notifications are allowed now.
 */
export async function requestNotificationPermission(): Promise<boolean> {
  await ensureNotificationSetup()
  const current = await refreshNotificationPermission()
  if (current === 'granted') return true
  if (current === 'blocked') {
    await Linking.openSettings()
    return false
  }
  const next = toPermission(await Notifications.requestPermissionsAsync())
  $permission.set(next)
  return next === 'granted'
}

// --- Alarms that reached this phone -------------------------------------------------------------------------------

// The alarm screen reads an alarm from here: a test alarm is never stored on the server, and the alarm must open
// even offline. Kept in MMKV, so an alarm opened from a notification after a cold start is still found.
const KEEP_ALARMS = 20
const $ringingAlarms = persistentAtom('ringing-alarms', z.array(ringingAlarmSchema), [])

export function rememberRingingAlarm(alarm: RingingAlarm) {
  $ringingAlarms.set(rememberAlarm($ringingAlarms.get(), alarm, KEEP_ALARMS))
}

export function useRingingAlarm(eventId: string): RingingAlarm | undefined {
  return useStore($ringingAlarms).find((alarm) => alarm.eventId === eventId)
}

/** The alarm a notification carries, or null when it is not one of ours. */
export function alarmFromNotification(notification: Notifications.Notification): RingingAlarm | null {
  const { request } = notification
  return ringingAlarmFrom({
    identifier: request.identifier,
    title: request.content.title,
    body: request.content.body,
    data: request.content.data,
  })
}

/** Stops the alarm's sound and speech and takes its notification out of the tray (full-screen or baseline). */
export async function silenceAlarm(alarm: Pick<RingingAlarm, 'notificationId'>) {
  stopNativeAlarm()
  if (alarm.notificationId) await Notifications.dismissNotificationAsync(alarm.notificationId).catch(() => undefined)
}

/**
 * Rings this phone at once, without the server (ARCHITECTURE.md §7 "Test alarm"): the full-screen alarm, or the
 * baseline notification when it cannot start. Works offline and in every mode. With a token it names it, so "Exit
 * now" has somewhere to go. Returns the alarm when the full-screen alarm rang, so the caller opens its screen (the
 * baseline notification opens it when it arrives).
 */
export async function ringLocalTestAlarm(token: { mint: string; symbol: string } | null): Promise<RingingAlarm | null> {
  await ensureNotificationSetup()
  const body: PushBody = {
    type: 'test',
    eventId: `local-${Date.now()}`,
    ruleId: null,
    level: 'alarm',
    mint: token?.mint ?? null,
    symbol: token?.symbol ?? null,
    speech: alarmsCopy.localTestSpeech,
    paperValueUsd: null,
    exitValueUsd: null,
    firedAt: new Date().toISOString(),
    simulated: false,
  }
  const title = alarmsCopy.localTestTitle(body.symbol)
  const identifier = `local-${body.eventId}`
  if (ringNatively({ identifier, title, message: alarmsCopy.localTestMessage, body })) {
    return ringingAlarmFrom({ identifier, title, body: alarmsCopy.localTestMessage, data: body })
  }
  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body: alarmsCopy.localTestMessage,
      data: body,
      categoryIdentifier: ALARM_CATEGORY_ID,
      sound: ALARM_SOUND,
      priority: Notifications.AndroidNotificationPriority.MAX,
    },
    trigger: { channelId: ALARM_CHANNEL_ID },
  })
  return null
}

/**
 * Shows a push that arrived while Exit is open. expo-notifications leaves a data-only push unshown in the
 * foreground (it only tells the app), so the alarm would be silent; this posts the same alarm on its channel, with
 * the same buttons. The copy comes back through the received listener as a local notification.
 */
export async function presentPushInForeground(alarm: RingingAlarm, data: Record<string, unknown>) {
  await ensureNotificationSetup()
  await Notifications.scheduleNotificationAsync({
    identifier: `push-${alarm.eventId}`,
    content: {
      title: alarm.headline,
      body: alarm.message,
      data,
      categoryIdentifier: ALARM_CATEGORY_ID,
      sound: alarm.level === 'alarm' ? ALARM_SOUND : undefined,
      priority: Notifications.AndroidNotificationPriority.MAX,
    },
    trigger: { channelId: alarm.level === 'alarm' ? ALARM_CHANNEL_ID : PUSH_CHANNEL_ID },
  })
}

/**
 * Rings the full-screen alarm for an alarm-level push that arrived while Exit is open (with Exit closed the module
 * rings it by itself). Returns false when it could not; the caller then shows it as before.
 */
export function ringPushNatively(alarm: RingingAlarm, data: Record<string, unknown>): boolean {
  const body = pushBodySchema.safeParse(data)
  if (!body.success || alarm.level !== 'alarm' || !alarm.notificationId) return false
  return ringNatively({
    identifier: alarm.notificationId,
    title: alarm.headline,
    message: alarm.message,
    body: body.data,
  })
}
