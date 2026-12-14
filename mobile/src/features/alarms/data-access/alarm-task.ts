import * as Notifications from 'expo-notifications'
import * as TaskManager from 'expo-task-manager'

import { refreshWidgets } from '@/features/widget'
import { ALARM_ACTION, ringingAlarmFrom, taskNotificationData } from '../util/ringing-alarm'
import { stopNativeAlarm } from './native-alarm'
import { snoozeOnServer } from './snooze-on-server'

// The background task of expo-notifications (ARCHITECTURE.md §7). On Android it runs for every push that arrives
// and for action buttons that do not open the app, also when the app is closed. Showing the alarm needs no
// JavaScript (the native services do it from the push data); this task only takes an alarm away when Snooze or
// Dismiss is pressed, because Android leaves a notification in place after an action button, and Snooze also pauses
// the rule on the server for 15 minutes (Phase 4.4). A push that arrives also redraws the home-screen widgets
// (Phase 5.1). It must be defined
// at module scope of a file loaded at start: `index.js` imports this file.
const ALARM_TASK = 'exit-alarm-notification-task'

function isResponse(payload: Notifications.NotificationTaskPayload): payload is Notifications.NotificationResponse {
  return 'actionIdentifier' in payload
}

TaskManager.defineTask<Notifications.NotificationTaskPayload>(ALARM_TASK, async ({ data }) => {
  if (!data) return
  if (!isResponse(data)) {
    // A push woke the app: a good moment to redraw the home-screen widgets (ARCHITECTURE.md §8).
    await refreshWidgets()
    return
  }
  const { actionIdentifier, notification } = data
  if (actionIdentifier === ALARM_ACTION.snooze || actionIdentifier === ALARM_ACTION.dismiss) {
    // The full-screen alarm keeps ringing until told; the baseline one stops when its notification goes.
    stopNativeAlarm()
    await Notifications.dismissNotificationAsync(notification.request.identifier).catch(() => undefined)
  }
  if (actionIdentifier === ALARM_ACTION.snooze) {
    const { request } = notification
    const alarm = ringingAlarmFrom({
      identifier: request.identifier,
      title: request.content.title,
      body: request.content.body,
      data: taskNotificationData(request.content),
    })
    // Nobody is looking at the app here; if the server cannot be reached the alarm was still silenced.
    await snoozeOnServer(alarm?.ruleId ?? null).catch(() => undefined)
  }
})

void Notifications.registerTaskAsync(ALARM_TASK).catch(() => undefined)
