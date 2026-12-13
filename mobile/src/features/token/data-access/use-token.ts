import { useQuery, useQueryClient } from '@tanstack/react-query'

import { apiClient } from '@/lib/api/client'
import { isApiError } from '@/lib/api/api-error'
import type { ChartRange, Holding, Portfolio, TokenChart, TokenDetail } from '@/lib/api/contract'
import type { DataView } from '@/lib/data-view'
import { toDataView, withDevDataState } from '@/lib/data-view'
import { useDevDataState } from '@/lib/dev-data-state'
import { useIsOnline } from '@/lib/query-network'
import { queryKeys } from '@/lib/query-keys'

/**
 * Everything the token screen shows, from `GET /v1/tokens/:mint?wallet=` (Level-1 exit value, signals, pools, PnL).
 * Persisted to MMKV like the portfolio, so a cold start offline shows the last known detail with its age. `null`
 * data means CoinGecko knows nothing about the mint (404 `token_not_found`), which the screen shows as empty.
 */
export function useToken(mint: string, wallet: string | null): DataView<TokenDetail | null> {
  const isOnline = useIsOnline()
  const devState = useDevDataState()
  const query = useQuery({
    queryKey: queryKeys.token(mint, wallet),
    queryFn: async ({ signal }) => {
      try {
        return await apiClient.getToken(mint, wallet, signal)
      } catch (error) {
        if (isApiError(error) && error.status === 404 && error.code === 'token_not_found') return null
        throw error
      }
    },
    meta: { persist: true },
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
  return withDevDataState(view, devState, null)
}

/** The price line for one range (`GET /v1/tokens/:mint/chart`). Its own request, so the chart loads and fails alone. */
export function useTokenChart(mint: string, range: ChartRange): DataView<TokenChart> {
  const isOnline = useIsOnline()
  const query = useQuery({
    queryKey: queryKeys.tokenChart(mint, range),
    queryFn: ({ signal }) => apiClient.getTokenChart(mint, range, signal),
    meta: { persist: true },
  })
  return toDataView({
    data: query.data,
    error: query.error,
    fetchStatus: query.fetchStatus,
    isOnline,
    updatedAt: query.dataUpdatedAt || undefined,
    refetch: query.refetch,
  })
}

/**
 * What the portfolio already knows about the token (from the query cache), so the title bar and the shared icon can
 * draw before the detail has loaded.
 */
export function useTokenPreview(
  mint: string,
  wallet: string | null,
): Pick<Holding, 'symbol' | 'name' | 'iconUrl' | 'grade'> | undefined {
  const queryClient = useQueryClient()
  if (!wallet) return undefined
  for (const [, portfolio] of queryClient.getQueriesData<Portfolio>({ queryKey: queryKeys.portfolios(wallet) })) {
    const holding = portfolio?.holdings.find((item) => item.mint === mint)
    if (holding) return holding
  }
  return undefined
}
