import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'
import { z } from 'zod'

import { apiClient } from '@/lib/api/client'
import { appVersion } from '@/lib/app-info'
import { currentSessionToken } from '@/lib/session'
import { persistentAtom } from '@/lib/storage'
import { ensureNotificationSetup } from './alarm-notifications'

// This phone as a push target of the signed-in wallet (`POST /v1/devices`, DATA.md §6). The server keeps the FCM
// token; the phone keeps the device id so it can remove itself again on sign-out.
const pushDeviceSchema = z.object({ id: z.string(), wallet: z.string(), fcmToken: z.string() })
type PushDevice = z.infer<typeof pushDeviceSchema>

const $pushDevice = persistentAtom<PushDevice | null>('push-device', pushDeviceSchema.nullable(), null)

// Registered with the server since this start. Registering again on each start refreshes "last seen" and moves
// the token back to this wallet if another wallet on this phone took it.
let confirmedThisStart: string | null = null
let inFlight: Promise<void> | null = null

function deviceModel(): string | undefined {
  return Platform.OS === 'android' ? Platform.constants.Model.slice(0, 100) : undefined
}

/**
 * Tells the server to send this wallet's alarms to this phone. Needs notification permission and a session.
 * Resolves once the server has the current token; throws an `ApiError` when it could not be reached. Calls that
 * overlap share one request.
 */
export function registerPushDevice(wallet: string): Promise<void> {
  inFlight ??= register(wallet).finally(() => {
    inFlight = null
  })
  return inFlight
}

async function register(wallet: string, givenToken?: string) {
  await ensureNotificationSetup()
  const fcmToken = givenToken ?? String((await Notifications.getDevicePushTokenAsync()).data)
  const known = $pushDevice.get()
  const key = `${wallet}:${fcmToken}`
  if (confirmedThisStart === key && known?.wallet === wallet && known.fcmToken === fcmToken) return
  const { id } = await apiClient.registerDevice({ fcmToken, model: deviceModel(), appVersion })
  $pushDevice.set({ id, wallet, fcmToken })
  confirmedThisStart = key
}

/**
 * For the push-token listener. expo-notifications also fires that listener every time the app reads the token, so
 * this registers only a token the server does not have yet, and never reads the token itself (that would loop).
 */
export function registerChangedPushToken(wallet: string, fcmToken: string): Promise<void> {
  const known = $pushDevice.get()
  if (known?.wallet === wallet && known.fcmToken === fcmToken) return Promise.resolve()
  return register(wallet, fcmToken)
}

/**
 * Stops alarms to this phone; call it before the session goes away (sign-out). The request takes the session
 * token when it starts, so sign-out need not wait for it. Best effort: when the server cannot be reached the phone
 * forgets the device anyway, and the server drops it once another wallet registers the token or FCM reports it gone.
 */
export function unregisterPushDevice() {
  const known = $pushDevice.get()
  $pushDevice.set(null)
  confirmedThisStart = null
  if (!known || !currentSessionToken()) return
  void apiClient.unregisterDevice(known.id).catch(() => undefined)
}
