import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister'
import { QueryClient } from '@tanstack/react-query'
import type { PersistQueryClientProviderProps } from '@tanstack/react-query-persist-client'
import { createMMKV } from 'react-native-mmkv'

import { isRetryableError } from '@/lib/api/api-error'
import { appVersion } from '@/lib/app-info'

declare module '@tanstack/react-query' {
  interface Register {
    // `persist: true` opts a query into the MMKV cache, so cold starts show the last known data.
    queryMeta: { persist?: boolean }
  }
}

const DAY_MS = 24 * 60 * 60 * 1000

// Defaults from ARCHITECTURE.md §3.4.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // gcTime must be at least the persister's maxAge, or restored data is dropped early.
      gcTime: DAY_MS,
      retry: (failureCount, error) => failureCount < 2 && isRetryableError(error),
      refetchOnWindowFocus: true,
    },
    mutations: {
      // The default pauses a mutation while the phone is offline and sends it on reconnect, with a spinner that
      // never ends in between. Here it runs at once and fails as a network error, which every screen has words for;
      // a signed sale or a sign-in must never go out later behind the user's back.
      networkMode: 'always',
    },
  },
})

const storage = createMMKV({ id: 'query-cache' })

// The async persister also accepts a synchronous storage; the sync persister is deprecated.
const persister = createAsyncStoragePersister({
  storage: {
    getItem: (key) => storage.getString(key) ?? null,
    setItem: (key, value) => {
      storage.set(key, value)
    },
    removeItem: (key) => {
      storage.remove(key)
    },
  },
})

export const queryPersistOptions: PersistQueryClientProviderProps['persistOptions'] = {
  persister,
  maxAge: DAY_MS,
  // A new app version may read a different contract: start with an empty cache.
  buster: appVersion ?? 'unknown',
  dehydrateOptions: {
    shouldDehydrateQuery: (query) => query.meta?.persist === true && query.state.status === 'success',
  },
}
