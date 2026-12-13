// Delivery of one push to every phone of a wallet (DATA.md §5 "fan-out"). Devices FCM reports as gone are removed.
import { deleteDeviceTokens, listDeviceTokens } from '../db/devices'
import { createFcmClient, type FcmConfig, getAccessToken } from './fcm'

export type DeliveryResult = { devices: number; delivered: number; removed: number; failed: number }

export async function deliverToWallet(
  db: D1Database,
  config: FcmConfig,
  wallet: string,
  data: Record<string, string>,
): Promise<DeliveryResult> {
  const tokens = await listDeviceTokens(db, wallet)
  if (tokens.length === 0) return { devices: 0, delivered: 0, removed: 0, failed: 0 }
  // Get the access token before fanning out, so parallel sends share it and a bad key fails once (FcmError).
  await getAccessToken(config, Date.now())
  const fcm = createFcmClient(config)
  const outcomes = await Promise.all(tokens.map(async (token) => ({ token, outcome: await fcm.send(token, data) })))
  const gone: string[] = []
  let delivered = 0
  let failed = 0
  for (const { token, outcome } of outcomes) {
    if (outcome.ok) delivered += 1
    else if (outcome.kind === 'unregistered') gone.push(token)
    else {
      failed += 1
      console.warn(JSON.stringify({ msg: 'fcm_send_failed', status: outcome.status, code: outcome.code }))
    }
  }
  await deleteDeviceTokens(db, gone)
  return { devices: tokens.length, delivered, removed: gone.length, failed }
}
