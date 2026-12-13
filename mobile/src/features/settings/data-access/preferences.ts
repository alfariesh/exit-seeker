import { z } from 'zod'

import { persistentAtom } from '@/lib/storage'

// Display and alarm switches from the Settings tab. They survive a restart (MMKV). Nothing reads them yet: hide dust
// starts steering the Portfolio in Phase 2.2, sound and voice the alarm in Phase 4.5.
export const $hideDust = persistentAtom('hide-dust', z.boolean(), true)
export const $alarmSound = persistentAtom('alarm-sound', z.boolean(), true)
export const $alarmVoice = persistentAtom('alarm-voice', z.boolean(), true)
