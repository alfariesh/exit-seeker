// The FCM data payload of an alarm (DATA.md §7, ARCHITECTURE.md §7). Pure. All FCM data values are strings;
// `title`, `message`, `channelId` and `categoryId` let expo-notifications show the alarm with no JavaScript
// running, and our own fields travel as one JSON string in `body`. No wallet address, no personal data.
import { PUSH_CATEGORY_ALARM, PUSH_CHANNEL_ALARM, PUSH_CHANNEL_PUSH } from '../config/constants'
import type { AlarmLevel, PushBody } from '../contract'

export type PushContent = { title: string; message: string; body: PushBody }

/** FCM refuses a message whose data (keys and values) exceeds 4096 bytes. */
export const FCM_MAX_DATA_BYTES = 4096

export function channelFor(level: AlarmLevel): string | null {
  if (level === 'alarm') return PUSH_CHANNEL_ALARM
  if (level === 'push') return PUSH_CHANNEL_PUSH
  // Silent alarms live in the in-app history only.
  return null
}

/** The data map for one push, or null when the level sends nothing. */
export function pushData(content: PushContent): Record<string, string> | null {
  const channelId = channelFor(content.body.level)
  if (!channelId) return null
  return {
    title: content.title,
    message: content.message,
    channelId,
    categoryId: PUSH_CATEGORY_ALARM,
    body: JSON.stringify(content.body),
  }
}

export function dataSizeBytes(data: Record<string, string>): number {
  const encoder = new TextEncoder()
  let total = 0
  for (const [key, value] of Object.entries(data)) total += encoder.encode(key).length + encoder.encode(value).length
  return total
}

/**
 * A test alarm (POST /alarms/test). It rings like a real alarm so the owner hears what one sounds like, and says
 * plainly that nothing happened. With an armed token it names it, so "Exit now" has a token to open.
 */
export function testAlarmContent(input: {
  eventId: string
  mint: string | null
  symbol: string | null
  firedAt: string
}): PushContent {
  const subject = input.symbol ? `Test alarm for ${input.symbol}` : 'Test alarm'
  return {
    title: subject,
    message: 'This is how an Exit alarm sounds. Nothing happened to your tokens.',
    body: {
      type: 'test',
      eventId: input.eventId,
      // A test pauses nothing: its Snooze only silences the phone.
      ruleId: null,
      level: 'alarm',
      mint: input.mint,
      symbol: input.symbol,
      speech: 'This is a test alarm from Exit. Nothing happened to your tokens.',
      paperValueUsd: null,
      exitValueUsd: null,
      firedAt: input.firedAt,
      simulated: false,
    },
  }
}
