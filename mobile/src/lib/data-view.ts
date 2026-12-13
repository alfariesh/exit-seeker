import { useStore } from '@nanostores/react'

import { apiErrorCopy } from './copy'
import { $devDataState } from './dev-data-state'
import { useIsOnline } from './query-network'

/** What a data screen renders from: every screen handles all three, plus `isOffline` and empty data. */
export type DataView<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string; retry: () => void }
  | { status: 'ready'; data: T; isOffline: boolean; updatedAt: number }

const OFFLINE_FIXTURE_AGE_MS = 6 * 60_000
const RETRY_DELAY_MS = 700

function retryFixture() {
  $devDataState.set('loading')
  setTimeout(() => $devDataState.set('ready'), RETRY_DELAY_MS)
}

/**
 * Serves fixture data in the state chosen in the developer menu. The real hooks (Phase 2.2 and 2.4) return the
 * same `DataView` from React Query, so the screens do not change when live data arrives.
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
  }
}
