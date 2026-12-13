import * as Notifications from 'expo-notifications'
import * as TaskManager from 'expo-task-manager'

import { ALARM_ACTION } from '../util/ringing-alarm'

// The background task of expo-notifications (ARCHITECTURE.md §7). On Android it runs for every push that arrives
// and for action buttons that do not open the app, also when the app is closed. Showing the alarm needs no
// JavaScript (the native service does it from the push data); this task only takes an alarm away when Snooze or
// Dismiss is pressed, because Android leaves a notification in place after an action button. It must be defined
// at module scope of a file loaded at start: `index.js` imports this file.
const ALARM_TASK = 'exit-alarm-notification-task'

function isResponse(payload: Notifications.NotificationTaskPayload): payload is Notifications.NotificationResponse {
  return 'actionIdentifier' in payload
}

TaskManager.defineTask<Notifications.NotificationTaskPayload>(ALARM_TASK, async ({ data }) => {
  if (!data || !isResponse(data)) return
  const { actionIdentifier, notification } = data
  if (actionIdentifier === ALARM_ACTION.snooze || actionIdentifier === ALARM_ACTION.dismiss) {
    await Notifications.dismissNotificationAsync(notification.request.identifier).catch(() => undefined)
  }
})

void Notifications.registerTaskAsync(ALARM_TASK).catch(() => undefined)
