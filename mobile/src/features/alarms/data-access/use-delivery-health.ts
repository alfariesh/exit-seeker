import { useStore } from '@nanostores/react'
import { atom } from 'nanostores'
import { AppState } from 'react-native'

import type { DeliveryHealth, DeliveryRow } from '../util/delivery-health'
import { deliveryRows, thingsToFix } from '../util/delivery-health'
import { refreshNotificationPermission, requestNotificationPermission } from './alarm-notifications'
import { openDeliverySettings, readDeliveryHealth } from './native-alarm'

// The delivery health check, read again whenever Exit comes back to the front: the owner fixes a row in the phone
// settings and returns, and the row reflects the change at once.
const $health = atom<DeliveryHealth | null>(null)

export function refreshDeliveryHealth() {
  $health.set(readDeliveryHealth())
}

export function watchDeliveryHealth(): () => void {
  refreshDeliveryHealth()
  const subscription = AppState.addEventListener('change', (state) => {
    if (state === 'active') refreshDeliveryHealth()
  })
  return () => subscription.remove()
}

/** The rows, or null when this build has no delivery check (no native module). */
export function useDeliveryHealth(): { rows: DeliveryRow[] | null; toFix: number } {
  const health = useStore($health)
  const rows = health ? deliveryRows(health) : null
  return { rows, toFix: rows ? thingsToFix(rows) : 0 }
}

/** Runs a row's fix: the notification prompt, or the system screen for it. */
export async function fixDeliveryRow(row: DeliveryRow) {
  if (!row.fix) return
  if (row.fix.target === 'permission') {
    await requestNotificationPermission()
    await refreshNotificationPermission()
    refreshDeliveryHealth()
    return
  }
  await openDeliverySettings(row.fix.target, row.fix.channelId)
}
