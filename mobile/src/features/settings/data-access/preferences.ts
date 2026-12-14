import { z } from 'zod'

import { syncAlarmPreferences } from '@/features/alarms'
import { persistentAtom } from '@/lib/storage'

// Display and alarm switches from the Settings tab. They survive a restart (MMKV). Hide dust steers the portfolio
// request (`includeDust`). Sound and voice steer the full-screen alarm, which rings with no JavaScript running, so
// they are copied to the alarm module at start and on every change.
export const $hideDust = persistentAtom('hide-dust', z.boolean(), true)
export const $alarmSound = persistentAtom('alarm-sound', z.boolean(), true)
export const $alarmVoice = persistentAtom('alarm-voice', z.boolean(), true)

function copyToAlarm() {
  syncAlarmPreferences($alarmSound.get(), $alarmVoice.get())
}
copyToAlarm()
$alarmSound.listen(copyToAlarm)
$alarmVoice.listen(copyToAlarm)
