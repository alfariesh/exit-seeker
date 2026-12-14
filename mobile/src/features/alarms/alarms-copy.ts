import type { AlarmLevel, AlarmRule, AlarmRuleType, AlarmWindow } from '@/lib/api/contract'
import type { DeliveryRow, DeliveryRowKey } from './util/delivery-health'

const NBSP = ' '

export const alarmLevelCopy: Record<AlarmLevel, { label: string; description: string }> = {
  silent: { label: 'Silent', description: 'Kept in the history only' },
  push: { label: 'Notification', description: 'A normal notification' },
  alarm: { label: 'Alarm', description: 'Full screen, loud and spoken' },
}

export const alarmRuleTypeCopy: Record<AlarmRuleType, { label: string; description: string }> = {
  liquidity_drop: {
    label: 'Liquidity',
    description: 'Rings when the money in the pools you would sell into falls fast.',
  },
  price_drop: {
    label: 'Price',
    description: 'Rings when the price falls from its highest point in the window. Checked once a minute.',
  },
  exit_gap: {
    label: 'Exit gap',
    description: 'Rings when selling now would leave more than this share of the paper value behind.',
  },
}

export function alarmWindowLabel(windowMin: AlarmWindow): string {
  return windowMin === 60 ? `1${NBSP}hour` : `${windowMin}${NBSP}min`
}

// Why a rule could not be saved, by the server's error code (DATA.md §6, D-041).
const ruleErrors: Record<string, string> = {
  slot_limit_reached: 'All your slots are used. Remove the alarms of another token in the Alarms tab, then try again.',
  watch_capacity_reached: 'Exit is watching as many tokens as it can right now. Try this alarm again later.',
  rule_exists: 'This token already has this alarm. It was reloaded; change it instead.',
  rule_not_found: 'This alarm was removed meanwhile. The list was reloaded.',
  invalid_threshold: 'Choose a threshold between 1 and 99 %.',
}

/** What a rule watches for, as one sentence. Thresholds and windows are whole numbers set by the user. */
export function alarmRuleSentence(rule: Pick<AlarmRule, 'type' | 'thresholdPct' | 'windowMin'>): string {
  const percent = `${rule.thresholdPct}${NBSP}%`
  const window = alarmWindowLabel(rule.windowMin)
  if (rule.type === 'liquidity_drop') return `Sell-side liquidity drops ${percent} within ${window}`
  if (rule.type === 'price_drop') return `Price drops ${percent} from its high within ${window}`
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
  listAnd: (head: string, last: string) => `${head} and ${last}`,
  ringingFired: (time: string) => `Fired ${time}`,
  title: 'Alarms',
  tabArmed: 'Armed',
  tabHistory: 'History',
  slots: (used: number, limit: number) => `${used} of ${limit} slots used`,
  slotsExplain: 'A slot is one token, however many alarms it has.',
  slotsSeeker:
    'Verified Seeker owners get 10 slots: sign in with the wallet that holds your Seeker Genesis Token. See Settings → Seeker.',
  slotsSeekerVerified: 'Seeker verified: this wallet holds a Seeker Genesis Token.',
  ruleErrors,
  ruleSaveFailed: 'The alarm was not saved',
  ruleDeleteFailed: 'The alarm was not removed',
  ruleSwitchFailed: 'The alarm was not changed',
  ruleArmed: (symbol: string) => `Alarm armed for ${symbol}`,
  ruleSaved: 'Alarm saved',
  ruleDeleted: 'Alarm removed',
  ruleEnabled: (symbol: string) => `Alarm for ${symbol} is on`,
  ruleDisabled: (symbol: string) => `Alarm for ${symbol} is off`,
  snoozedUntil: (time: string) => `Snoozed until ${time}`,
  offState: 'Off',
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
  deliveryToFix: (count: number) =>
    `${count} ${count === 1 ? 'setting stops' : 'settings stop'} alarms from ringing fully on this phone.`,
  deliveryFixInSettings: 'Fix in Settings',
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
  // The full-screen alarm's own channel is named in `modules/exit-alarm` (Android strings): "Alarms".
  channelAlarm: 'Alarms (backup)',
  channelAlarmDescription: 'Used when the full-screen alarm cannot start.',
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
  emptyArmedAction: 'Go to portfolio',
  emptyHistoryTitle: 'No alarms have fired',
  emptyHistoryDescription: 'When an alarm fires, it is listed here with what happened.',
  simulated: 'Simulated',
  a11yRuleSwitch: (symbol: string) => `Alarm for ${symbol}`,

  ringingExit: 'Exit now',
  ringingViewToken: 'View token',
  ringingSnooze: 'Snooze 15 min',
  ringingDismiss: 'Dismiss',
  ringingSnoozed: 'Snoozed for 15 minutes',
  ringingSnoozedDescription: 'The alarm stays armed and rings again if it still applies after that.',
  ringingSilenced: 'Alarm silenced',
  ringingSilencedTest: 'A test alarm pauses nothing.',
  ringingSnoozeFailed: (reason: string) => `Silenced on this phone, but the pause did not reach Exit. ${reason}`,
  ringingTest: 'Test',
  ringingGoneTitle: 'This alarm is no longer available',
  ringingGoneDescription: 'It may have been removed from the history.',
  ringingUnlockToSell: 'Unlock the phone to sell',
  ringingUnlockToSellDescription: 'Selling opens your wallet, so the phone must be unlocked first.',

  // Settings → Alarm delivery (ARCHITECTURE.md §7 health check).
  healthOk: 'OK',
  healthFix: 'Fix',
  healthCheck: 'Check',
  healthUnavailable: 'The delivery check is not in this build',

  // The rule editor on the token screen (DESIGN.md §6.4).
  editorTitle: 'Alarm',
  editorType: 'Watch for',
  editorArmed: 'Armed',
  editorLevel: 'How loud',
  editorThreshold: 'Threshold',
  editorThresholdValue: (percent: number) => `${percent}${NBSP}%`,
  editorWindow: 'Within',
  editorArm: 'Arm alarm',
  editorSave: 'Save changes',
  editorDelete: 'Remove alarm',
  editorDeleteTitle: (symbol: string) => `Remove this alarm for ${symbol}?`,
  editorDeleteDescription: 'Exit stops watching for it. If it was the last alarm of this token, its slot is freed.',
  editorDeleteConfirm: 'Remove',
  editorSlotsFullTitle: 'All slots are used',
  editorSlotsFull: (limit: number) =>
    limit === 1
      ? 'You can watch one token at a time, and its slot is taken. Remove the alarms of that token in the Alarms tab to arm one here.'
      : `You can watch up to ${limit} tokens at once, and all ${limit} slots are taken. Remove the alarms of another token in the Alarms tab to arm one here.`,
  editorOpenAlarms: 'Open Alarms',
  editorNotHeld: 'You do not hold this token, so there is nothing for an alarm to protect.',
  editorLoadFailed: 'Your alarms could not be loaded.',
  editorOffline: 'You are offline. Alarms can be changed once you are back online.',

  // The first-run offer on the portfolio (PRODUCT.md §6.5, §8). Nothing is armed until the user confirms.
  offerTitle: (count: number) =>
    count === 1 ? 'Arm a liquidity alarm on your top holding?' : `Arm liquidity alarms on your top ${count} holdings?`,
  offerDescription: (symbols: string) =>
    `Exit rings this phone if the sell-side liquidity of ${symbols} drops 25${NBSP}% within 15${NBSP}minutes. Exit asks for permission to send notifications first. You can change or remove the alarms at any time.`,
  offerConfirm: 'Arm alarms',
  offerLater: 'Not now',
  offerDone: (count: number) => (count === 1 ? 'One alarm armed' : `${count} alarms armed`),
  offerPartial: (armed: number, wanted: number) => `${armed} of ${wanted} alarms armed`,
  offerNoNotifications: 'Alarms are armed, but notifications are off, so they cannot ring this phone yet.',
}

const healthText = {
  notifications: {
    title: 'Notifications',
    ok: 'Allowed',
    off: 'Off: no alarm can reach this phone',
  },
  channel: {
    title: 'Alarm channel',
    ok: 'On, at full importance',
    quiet: 'Set to silent: alarms make no sound',
    blocked: 'Turned off: alarms are not shown',
    missing: 'Not set up yet: open Exit once more',
  },
  fullScreen: {
    title: 'Full-screen alarm',
    ok: 'Wakes the screen and opens over the lock screen',
    off: 'Not allowed: only a notification at the top',
  },
  dnd: {
    title: 'Do Not Disturb',
    bypass: 'Exit may ring through it',
    alarms: 'Lets alarms ring through it, Exit included',
    off: 'Blocks alarms: Exit stays silent while it is on',
  },
  battery: {
    title: 'Battery optimisation',
    ok: 'Exit may run in the background',
    off: 'Android may hold alarms back to save battery',
  },
  autostart: {
    title: 'Autostart (MIUI)',
    check: 'Turn on Autostart and set Battery saver to No restrictions',
  },
} satisfies Record<DeliveryRowKey, { title: string } & Record<string, string>>

/** The title and the state sentence of one Settings → Alarm delivery row. */
export function deliveryRowText(row: DeliveryRow): { title: string; description: string } {
  const text: Record<string, string> = healthText[row.key]
  return { title: text.title ?? '', description: text[row.reason] ?? '' }
}
