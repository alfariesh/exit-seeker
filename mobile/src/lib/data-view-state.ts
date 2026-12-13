import { apiErrorCopy, apiErrorMessage, stateCopy } from './copy'
import type { DevDataState } from './dev-data-state'
import { $devDataState } from './dev-data-state'

// The four states of a data screen and the pure mapping from a React Query result to them. Kept free of React
// Native imports so it runs in unit tests; the hooks live in `data-view.ts`.

/** What a data screen renders from: every screen handles all three, plus `isOffline` and empty data. */
export type DataView<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string; retry: () => void }
  | {
      status: 'ready'
      data: T
      isOffline: boolean
      /** When the data was fetched from CoinGecko (server time), so its age can be shown. */
      updatedAt: number
      /** Pull to refresh; resolves when the refetch has settled, whether it worked or not. */
      refresh?: () => Promise<void>
      /** The last refresh failed while online: the data on screen is older than it should be. */
      refreshError?: string
      /** Fixture data, labelled on screen as an example. */
      isExample?: boolean
    }

/** What `toDataView` needs from a React Query result; kept narrow so the mapping is a pure, tested function. */
export interface QueryViewInput<T> {
  data: T | undefined
  error: unknown
  /** React Query's `fetchStatus`: `paused` means it wants to fetch but the phone is offline. */
  fetchStatus: 'fetching' | 'paused' | 'idle'
  isOnline: boolean
  /** When the data was fetched upstream; falls back to when React Query received it. */
  updatedAt: number | undefined
  refetch: () => Promise<unknown>
}

/**
 * Maps a React Query result to the four states of a data screen (DESIGN.md §7). Data on hand always wins, even when
 * a refresh failed or the phone is offline: the screen shows it with its age instead of an error.
 */
export function toDataView<T>({
  data,
  error,
  fetchStatus,
  isOnline,
  updatedAt,
  refetch,
}: QueryViewInput<T>): DataView<T> {
  const retry = () => {
    void refetch()
  }
  if (data !== undefined) {
    const isOffline = !isOnline
    return {
      status: 'ready',
      data,
      isOffline,
      updatedAt: updatedAt ?? Date.now(),
      refresh: async () => {
        await refetch()
      },
      refreshError: error && !isOffline ? apiErrorMessage(error) : undefined,
    }
  }
  if (error) return { status: 'error', message: apiErrorMessage(error), retry }
  // Nothing cached and no connection: waiting would show a skeleton forever.
  if (fetchStatus === 'paused' || !isOnline) return { status: 'error', message: stateCopy.offlineNoCache, retry }
  return { status: 'loading' }
}

/**
 * Applies the developer menu's forced state (Settings → Developer → "Data screens show") to a live view, so all
 * four states can still be checked on the phone once the screens use live data. `ready` leaves the view alone.
 */
export function withDevDataState<T>(view: DataView<T>, state: DevDataState, empty: T): DataView<T> {
  const updatedAt = view.status === 'ready' ? view.updatedAt : Date.now()
  switch (state) {
    case 'ready':
      return view
    case 'loading':
      return { status: 'loading' }
    case 'error':
      return { status: 'error', message: apiErrorCopy.network, retry: retryFixture }
    case 'empty':
      return { status: 'ready', data: empty, isOffline: false, updatedAt }
    case 'offline':
      return view.status === 'ready'
        ? { ...view, isOffline: true, refreshError: undefined }
        : { status: 'error', message: stateCopy.offlineNoCache, retry: retryFixture }
  }
}

export const OFFLINE_FIXTURE_AGE_MS = 6 * 60_000
const RETRY_DELAY_MS = 700

export function retryFixture() {
  $devDataState.set('loading')
  setTimeout(() => $devDataState.set('ready'), RETRY_DELAY_MS)
}
