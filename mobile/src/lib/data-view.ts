import { useStore } from '@nanostores/react'

import type { DataView } from './data-view-state'
import { OFFLINE_FIXTURE_AGE_MS, retryFixture } from './data-view-state'
import { apiErrorCopy } from './copy'
import { $devDataState } from './dev-data-state'
import { useIsOnline } from './query-network'

export type { DataView, QueryViewInput } from './data-view-state'
export { toDataView, withDevDataState } from './data-view-state'

/**
 * Serves fixture data in the state chosen in the developer menu. The live hooks return the same `DataView` from
 * React Query (`toDataView`), so the screens do not change when live data arrives.
 */
export function useFixtureView<T>(ready: T, empty: T, loadedAt: number): DataView<T> {
  const state = useStore($devDataState)
  const isOnline = useIsOnline()

  if (state === 'loading') return { status: 'loading' }
  if (state === 'error') return { status: 'error', message: apiErrorCopy.network, retry: retryFixture }
  const isOffline = state === 'offline' || !isOnline
  return {
    status: 'ready',
    data: state === 'empty' ? empty : ready,
    isOffline,
    updatedAt: state === 'offline' ? loadedAt - OFFLINE_FIXTURE_AGE_MS : loadedAt,
    isExample: true,
  }
}
