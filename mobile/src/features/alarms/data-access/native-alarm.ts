import { requireOptionalNativeModule } from 'expo'
import { z } from 'zod'

import type { PushBody } from '@/lib/api/contract'
import type { DeliveryHealth, DeliveryFixTarget } from '../util/delivery-health'
import { deliveryHealthSchema } from '../util/delivery-health'
import type { RingingAlarm } from '../util/ringing-alarm'
import { ringingAlarmFrom } from '../util/ringing-alarm'

// The full-screen alarm (`modules/exit-alarm`, ARCHITECTURE.md §7 stage 2). With the app closed the module answers
// an alarm push by itself; this file is the app's side: ring an alarm the app holds, stop it, let the alarm screen
// leave the lock screen, and read the delivery settings. Every call degrades to the baseline (Phase 4.2) when the
// module is missing or throws, so an alarm is never lost to it.
type ExitAlarmNative = {
  setup(): void
  ring(identifier: string, title: string, message: string, body: string): void
  stop(): void
  current(): unknown
  takeLaunchedAlarm(): unknown
  releaseLockScreen(): Promise<void>
  unlock(): Promise<boolean>
  setPreferences(sound: boolean, voice: boolean): void
  deliveryHealth(): unknown
  openSettings(target: DeliveryFixTarget, channelId: string | null): Promise<boolean>
}

const native = requireOptionalNativeModule<ExitAlarmNative>('ExitAlarm')

function attempt<T>(run: (module: ExitAlarmNative) => T): T | null {
  if (!native) return null
  try {
    return run(native)
  } catch {
    return null
  }
}

/** Creates the full-screen alarm's channel. */
export function setUpNativeAlarm() {
  attempt((module) => module.setup())
}

/**
 * Rings the full-screen alarm (tone, speech, vibration, alarm notification with the usual buttons). Returns false
 * when it could not start; the caller then shows the baseline notification.
 */
export function ringNatively(alarm: { identifier: string; title: string; message: string; body: PushBody }): boolean {
  return (
    attempt((module) => {
      module.ring(alarm.identifier, alarm.title, alarm.message, JSON.stringify(alarm.body))
      return true
    }) ?? false
  )
}

/** Stops the sound and takes the full-screen alarm's notification away. Safe when nothing rings. */
export function stopNativeAlarm() {
  attempt((module) => module.stop())
}

const nativeAlarmSchema = z.object({
  identifier: z.string(),
  eventId: z.string(),
  title: z.string(),
  message: z.string(),
  body: z.string(),
  ringing: z.boolean(),
})

/** The alarm the module rang last, as the alarm screen needs it (the app may have started for it just now). */
export function nativeRingingAlarm(): RingingAlarm | null {
  return toRingingAlarm(attempt((module) => module.current()))
}

/**
 * The alarm whose full-screen intent just started the app over the lock screen, once; the app opens its screen.
 * Null when the app was opened any other way.
 */
export function takeLaunchedAlarm(): RingingAlarm | null {
  return toRingingAlarm(attempt((module) => module.takeLaunchedAlarm()))
}

/**
 * The alarm that is ringing right now, or null. Exit opened from the launcher, the recents or the widget while an
 * alarm rings (phone unlocked, or full-screen alarms not allowed) must show it too, with its way to stop it.
 */
export function ringingNativeAlarm(): RingingAlarm | null {
  const value = attempt((module) => module.current())
  const parsed = nativeAlarmSchema.safeParse(value)
  return parsed.success && parsed.data.ringing ? toRingingAlarm(value) : null
}

function toRingingAlarm(value: unknown): RingingAlarm | null {
  const parsed = nativeAlarmSchema.safeParse(value)
  if (!parsed.success) return null
  let data: unknown = null
  try {
    data = JSON.parse(parsed.data.body)
  } catch {
    return null
  }
  return ringingAlarmFrom({
    identifier: parsed.data.identifier,
    title: parsed.data.title,
    body: parsed.data.message,
    data,
  })
}

/** Puts the lock screen back over the app once the alarm screen is answered or closed. */
export async function releaseLockScreen() {
  await (attempt((module) => module.releaseLockScreen()) ?? Promise.resolve())
}

/** Asks Android to unlock the phone (no-op when it is not locked). Resolves to whether it is unlocked now. */
export async function unlockPhone(): Promise<boolean> {
  return (await attempt((module) => module.unlock())) ?? true
}

/** Settings → Sound and voice, for the module to read when an alarm rings with no JavaScript running. */
export function syncAlarmPreferences(sound: boolean, voice: boolean) {
  attempt((module) => module.setPreferences(sound, voice))
}

/** The phone's delivery settings now, or null without the module. */
export function readDeliveryHealth(): DeliveryHealth | null {
  const parsed = deliveryHealthSchema.safeParse(attempt((module) => module.deliveryHealth()))
  return parsed.success ? parsed.data : null
}

/** Opens the system screen that fixes one delivery row. */
export async function openDeliverySettings(target: DeliveryFixTarget, channelId: string | null): Promise<boolean> {
  return (await attempt((module) => module.openSettings(target, channelId))) ?? false
}
