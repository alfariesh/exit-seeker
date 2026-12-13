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

export const alarmsCopy = {
  title: 'Alarms',
  tabArmed: 'Armed',
  tabHistory: 'History',
  slots: (used: number, limit: number) => `${used} of ${limit} slots used`,
  slotsSeeker: 'Verified Seeker owners get 10 slots.',
  testTitle: 'Alarm delivery',
  testHealthy: 'This phone is ready to ring.',
  testFix: (count: number) => (count === 1 ? '1 thing to fix in Settings' : `${count} things to fix in Settings`),
  testButton: 'Send test alarm',
  testNote:
    'Example status. The test opens the alarm screen without sound; real delivery checks arrive in a later build.',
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
  ringingSnoozed: 'Snoozed for 15 minutes',
  ringingSnoozedDescription: 'Example only: snoozing starts working with real alarms.',
  ringingGoneTitle: 'This alarm is no longer available',
  ringingGoneDescription: 'It may have been removed from the history.',
}
