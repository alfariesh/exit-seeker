import { useStore } from '@nanostores/react'
import { useQuery } from '@tanstack/react-query'

import { $hideDust } from '@/features/settings'
import { apiClient } from '@/lib/api/client'
import type { Portfolio } from '@/lib/api/contract'
import type { DataView } from '@/lib/data-view'
import { toDataView, useFixtureView, withDevDataState } from '@/lib/data-view'
import { useDevDataState } from '@/lib/dev-data-state'
import { fixtureEmptyPortfolio, fixtureLoadedAt, fixturePortfolio } from '@/lib/fixtures/portfolio'
import { useIsOnline } from '@/lib/query-network'
import { queryKeys } from '@/lib/query-keys'
import type { ViewMode } from '@/lib/view-mode'

/**
 * The portfolio of the wallet on screen, from `GET /v1/wallets/:address/portfolio`. Persisted to MMKV, so a cold
 * start (also offline) shows the last known numbers with their age. The sample wallet stays on fixture data until
 * the curated sample wallets exist (Phase 2.5, D-029).
 */
export function usePortfolio(mode: ViewMode): DataView<Portfolio> {
  const live = useLivePortfolio(mode.address, mode.kind !== 'sample')
  const example = useFixtureView(fixturePortfolio(mode.address), fixtureEmptyPortfolio(mode.address), fixtureLoadedAt)
  return mode.kind === 'sample' ? example : live
}

function useLivePortfolio(address: string, enabled: boolean): DataView<Portfolio> {
  const includeDust = !useStore($hideDust)
  const isOnline = useIsOnline()
  const devState = useDevDataState()
  const query = useQuery({
    queryKey: queryKeys.portfolio(address, includeDust),
    queryFn: ({ signal }) => apiClient.getPortfolio(address, { includeDust }, signal),
    enabled,
    meta: { persist: true },
    // Flipping "hide dust" keeps the list on screen while the other version loads; another wallet never borrows it.
    placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[1] === address ? previous : undefined),
  })
  const serverTime = query.data ? Date.parse(query.data.updatedAt) : Number.NaN
  const view = toDataView({
    data: query.data,
    error: query.error,
    fetchStatus: query.fetchStatus,
    isOnline,
    updatedAt: Number.isFinite(serverTime) ? serverTime : query.dataUpdatedAt || undefined,
    refetch: query.refetch,
  })
  return withDevDataState(view, devState, fixtureEmptyPortfolio(address))
}
