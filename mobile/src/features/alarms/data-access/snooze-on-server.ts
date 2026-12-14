import { apiClient } from '@/lib/api/client'
import { currentSessionToken } from '@/lib/session'

/**
 * Pauses the rule behind an alarm for 15 minutes on the server (`POST /v1/alarms/:id/snooze`), so the poller stays
 * quiet (DATA.md §5). Used where React is not running: the notification's Snooze button with the app closed. A test
 * alarm has no rule and a signed-out phone cannot pause one; both only silence the phone.
 */
export async function snoozeOnServer(ruleId: string | null): Promise<'snoozed' | 'nothing_to_pause'> {
  if (!ruleId || !currentSessionToken()) return 'nothing_to_pause'
  await apiClient.snoozeAlarmRule(ruleId)
  return 'snoozed'
}
