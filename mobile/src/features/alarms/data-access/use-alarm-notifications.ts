import * as Notifications from 'expo-notifications'
import { router } from 'expo-router'
import { useEffect } from 'react'
import { AppState } from 'react-native'

import { queryClient } from '@/lib/query-client'
import { queryKeys } from '@/lib/query-keys'
import { isSessionExpired, useSession } from '@/lib/session'
import { $viewMode, useViewMode } from '@/lib/view-mode'
import type { RingingAlarm } from '../util/ringing-alarm'
import { ALARM_ACTION, routeForAction } from '../util/ringing-alarm'
import {
  alarmFromNotification,
  ensureNotificationSetup,
  presentPushInForeground,
  rememberRingingAlarm,
  ringPushNatively,
  silenceAlarm,
  useNotificationPermission,
  watchNotificationPermission,
} from './alarm-notifications'
import { releaseLockScreen, ringingNativeAlarm, stopNativeAlarm, takeLaunchedAlarm } from './native-alarm'
import { registerChangedPushToken, registerPushDevice } from './push-device'
import { refreshDeliveryHealth, watchDeliveryHealth } from './use-delivery-health'
import { snoozeOnServer } from './snooze-on-server'

// With the app open, an alarm still shows as a notification with its sound (the alarm screen opens on top).
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
})

// A response can reach the app twice: as the "last response" after a cold start and through the listener.
const handled = new Set<string>()

function openAlarm(alarm: RingingAlarm, action: string) {
  const route = routeForAction(action, alarm, $viewMode.get())
  if (route) router.push(route)
}

function handleResponse(response: Notifications.NotificationResponse) {
  const key = `${response.notification.request.identifier}:${response.actionIdentifier}`
  if (handled.has(key)) return
  handled.add(key)
  const alarm = alarmFromNotification(response.notification)
  if (!alarm) return
  rememberRingingAlarm(alarm)
  // Android leaves a notification in place after an action button, and with it the sound.
  if (response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) void silenceAlarm(alarm)
  if (response.actionIdentifier === ALARM_ACTION.snooze) {
    // The background task pauses the rule too when the app is closed; a second pause changes nothing.
    void snoozeOnServer(alarm.ruleId)
      .then(() => queryClient.invalidateQueries({ queryKey: queryKeys.allAlarmRules() }))
      .catch(() => undefined)
    return
  }
  if (response.actionIdentifier === ALARM_ACTION.dismiss) return
  openAlarm(alarm, response.actionIdentifier)
}

function isPush(trigger: Notifications.NotificationTrigger | null): boolean {
  return trigger !== null && 'type' in trigger && trigger.type === 'push'
}

// The alarm screens opened since start, so an alarm and its foreground copy open it once.
const opened = new Set<string>()
// Alarms rung by the module since start; one that fails to ring there falls back to the notification, once.
const rung = new Set<string>()

/** Keeps an alarm for the alarm screen and opens that screen (once per alarm). */
export function showRingingAlarm(alarm: RingingAlarm) {
  rememberRingingAlarm(alarm)
  openOnce(alarm)
}

function handleReceived(notification: Notifications.Notification) {
  const alarm = alarmFromNotification(notification)
  if (!alarm) return
  // A real alarm is in the server's history now; the History list should show it without a pull.
  if (alarm.type === 'alarm') void queryClient.invalidateQueries({ queryKey: queryKeys.allAlarmHistory() })
  const { request } = notification
  // Exit is open, so the push did not ring by itself: ring the full-screen alarm, which plays the tone and speech.
  const data = request.content.data ?? {}
  // The same alarm delivered a second time (the server sends again when it is unsure): it already rings.
  if (isPush(request.trigger) && rung.has(alarm.eventId)) return
  if (isPush(request.trigger) && ringPushNatively(alarm, data)) {
    rung.add(alarm.eventId)
    showRingingAlarm(alarm)
    return
  }
  if (isPush(request.trigger) && alarm.level !== 'silent') {
    // Not shown by the library while Exit is open; show it, and handle the copy when it arrives.
    void presentPushInForeground(alarm, data).catch(() => {
      rememberRingingAlarm(alarm)
      openOnce(alarm)
    })
    return
  }
  rememberRingingAlarm(alarm)
  openOnce(alarm)
}

// An alarm that arrives while Exit is open also takes over the screen; a plain notification does not.
function openOnce(alarm: RingingAlarm) {
  if (alarm.level !== 'alarm' || opened.has(alarm.eventId)) return
  opened.add(alarm.eventId)
  openAlarm(alarm, Notifications.DEFAULT_ACTION_IDENTIFIER)
}

// The full-screen alarm starts (or brings back) the app over the lock screen; it opens the alarm screen from here.
// An alarm that rings without having started the app (phone in use, full-screen alarms off) is shown the same way
// as soon as Exit is in front.
function openLaunchedAlarm() {
  const alarm = takeLaunchedAlarm() ?? ringingNativeAlarm()
  if (!alarm) return
  if ($viewMode.get() === null) {
    // Nobody is signed in on this phone any more (the server could not be told at sign-out): there is no alarm
    // screen to show, so the sound stops and the lock screen comes back instead of Welcome sitting over it.
    stopNativeAlarm()
    void releaseLockScreen()
    return
  }
  showRingingAlarm(alarm)
}

/**
 * Alarm notifications for the whole app (mounted once in the root layout): sets up channels and actions, opens the
 * right screen for a tapped alarm (also when the tap started the app), and keeps this phone registered for the
 * signed-in wallet's pushes.
 */
export function useAlarmNotifications() {
  useEffect(() => {
    // The health check reads the channels, so it is read again once they exist.
    void ensureNotificationSetup()
      .then(refreshDeliveryHealth)
      .catch(() => undefined)
    const stopWatching = watchNotificationPermission()
    const stopWatchingHealth = watchDeliveryHealth()
    const received = Notifications.addNotificationReceivedListener(handleReceived)
    const responded = Notifications.addNotificationResponseReceivedListener(handleResponse)
    openLaunchedAlarm()
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') openLaunchedAlarm()
    })
    const last = Notifications.getLastNotificationResponse()
    if (last) {
      handleResponse(last)
      Notifications.clearLastNotificationResponse()
    }
    return () => {
      stopWatching()
      stopWatchingHealth()
      appState.remove()
      received.remove()
      responded.remove()
    }
  }, [])

  usePushRegistration()
}

/** The owner's wallet, while its session is valid; alarms are only sent to signed-in owners. */
function useSignedInOwner(): string | null {
  const mode = useViewMode()
  const session = useSession()
  if (mode?.kind !== 'owner' || session?.address !== mode.address || isSessionExpired(session)) return null
  return mode.address
}

function usePushRegistration() {
  const owner = useSignedInOwner()
  const permission = useNotificationPermission()

  useEffect(() => {
    if (owner === null || permission !== 'granted') return
    // A failure (offline, server busy) is tried again at the next start or permission change; the Alarms tab's
    // test registers again before it sends, and says so when that fails.
    void registerPushDevice(owner).catch(() => undefined)
  }, [owner, permission])

  useEffect(() => {
    if (owner === null) return
    const subscription = Notifications.addPushTokenListener(({ data }) => {
      void registerChangedPushToken(owner, String(data)).catch(() => undefined)
    })
    return () => subscription.remove()
  }, [owner])
}
