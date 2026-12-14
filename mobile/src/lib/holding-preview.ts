import { useQueryClient } from '@tanstack/react-query'

import type { Holding, Portfolio } from '@/lib/api/contract'
import { queryKeys } from '@/lib/query-keys'
import { useViewMode } from '@/lib/view-mode'

export type HoldingPreview = Pick<
  Holding,
  'symbol' | 'name' | 'iconUrl' | 'grade' | 'exitValueUsd' | 'paperValueUsd' | 'gapPct' | 'gapUsd'
>

/** What the wallet's portfolio already on the phone says about a token, or undefined. Never fetches. */
export function useHoldingPreview(mint: string, wallet: string | null): HoldingPreview | undefined {
  const queryClient = useQueryClient()
  if (!wallet) return undefined
  for (const [, portfolio] of queryClient.getQueriesData<Portfolio>({ queryKey: queryKeys.portfolios(wallet) })) {
    const holding = portfolio?.holdings.find((item) => item.mint === mint)
    if (holding) return holding
  }
  return undefined
}

/** The icon of a token in the wallet on screen; alarm rules and events carry no icon of their own. */
export function useHoldingIcon(mint: string): string | null {
  const mode = useViewMode()
  return useHoldingPreview(mint, mode?.address ?? null)?.iconUrl ?? null
}
