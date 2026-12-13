import type { AlarmLevel, AlarmRule } from '@/lib/api/contract'

const NBSP = ' '

export const alarmLevelCopy: Record<AlarmLevel, { label: string; description: string }> = {
  silent: { label: 'Silent', description: 'Kept in the history only' },
  push: { label: 'Notification', description: 'A normal notification' },
  alarm: { label: 'Alarm', description: 'Full screen, loud and spoken' },
}

/** What a rule watches for, as one sentence. Thresholds and windows are whole numbers set by the user. */
export function alarmRuleSentence(rule: Pick<AlarmRule, 'type' | 'thresholdPct' | 'windowMin'>): string {
  const percent = `${rule.thresholdPct}${NBSP}%`
  const window = `${rule.windowMin}${NBSP}min`
  if (rule.type === 'liquidity_drop') return `Sell-side liquidity drops ${percent} within ${window}`
  if (rule.type === 'price_drop') return `Price drops ${percent} within ${window}`
  return `Exit gap rises above ${percent}`
}

// Why a test alarm was refused, by the server's error code (DATA.md §6).
const testErrors: Record<string, string> = {
  no_devices: 'This phone is not registered for alarms yet. Turn on notifications and try again.',
  push_unavailable: 'Alarms cannot be sent right now. Try again later.',
  push_failed: 'The test alarm could not be delivered. Try again in a minute.',
  rate_limited: 'One test alarm a minute. Try again shortly.',
}

export const alarmsCopy = {
  title: 'Alarms',
  tabArmed: 'Armed',
  tabHistory: 'History',
  slots: (used: number, limit: number) => `${used} of ${limit} slots used`,
  slotsSeeker: 'Verified Seeker owners get 10 slots.',
  testTitle: 'Alarm delivery',
  deliveryReady: 'Notifications are on. Alarms can reach this phone.',
  deliveryReadyReadOnly: 'Notifications are on. A test rings this phone only; real alarms need your own wallet.',
  deliveryOff: 'Notifications are off for Exit, so no alarm can reach this phone.',
  deliveryBlocked: 'Notifications are blocked for Exit. Turn them on in the phone settings.',
  deliveryChecking: 'Checking notifications…',
  turnOn: 'Turn on notifications',
  openSettings: 'Open settings',
  testButton: 'Send test alarm',
  testLocalButton: 'Ring on this phone only',
  testNote: 'The test goes through the Exit server, like a real alarm. Lock the phone to hear it on the lock screen.',
  testNoteLocal: 'The test rings this phone without the internet. It is labelled as a test.',
  testNoteMore: 'Checks for battery saving and Do Not Disturb come in a later version.',
  testSent: 'Test alarm sent',
  testSentDescription: 'It should ring within a few seconds.',
  testFailed: 'The test alarm was not sent',
  testErrors,
  notificationsDenied: 'Without notifications Exit cannot ring this phone.',

  // The local test alarm, worded like the server's (api/src/domain/push-payload.ts).
  localTestTitle: (symbol: string | null) => (symbol ? `Test alarm for ${symbol}` : 'Test alarm'),
  localTestMessage: 'This is how an Exit alarm sounds. Nothing happened to your tokens.',
  localTestSpeech: 'This is a test alarm from Exit. Nothing happened to your tokens.',

  // Android notification channels and actions (ARCHITECTURE.md §7), as named in the phone's settings.
  channelAlarm: 'Alarms',
  channelAlarmDescription: 'Loud alarms when liquidity leaves a token you hold.',
  channelPush: 'Notifications',
  channelPushDescription: 'Quieter alerts you chose for a token.',
  channelStatus: 'Exit status',
  channelStatusDescription: 'Results of sales you started.',
  actionExitNow: 'Exit now',
  actionSnooze: 'Snooze 15 min',
  actionDismiss: 'Dismiss',

  readOnlyTitle: 'Alarms need your own wallet',
  readOnlyDescription:
    'An alarm watches the tokens you hold and rings this phone. Connect your wallet and sign in to arm one.',
  readOnlyAction: 'Use my own wallet',
  emptyArmedTitle: 'No alarms armed',
  emptyArmedDescription: 'Open a token in your portfolio to arm an alarm for it.',
  emptyHistoryTitle: 'No alarms have fired',
  emptyHistoryDescription: 'When an alarm fires, it is listed here with what happened.',
  simulated: 'Simulated',
  a11yRuleSwitch: (symbol: string) => `Alarm for ${symbol}`,

  ringingExit: 'Exit now',
  ringingViewToken: 'View token',
  ringingSnooze: 'Snooze 15 min',
  ringingDismiss: 'Dismiss',
  ringingSnoozed: 'Alarm silenced',
  ringingSnoozedDescription: 'Pausing the rule for 15 minutes is not available yet; it arrives with the alarm editor.',
  ringingTest: 'Test',
  ringingGoneTitle: 'This alarm is no longer available',
  ringingGoneDescription: 'It may have been removed from the history.',
}
