import { useQuery } from '@tanstack/react-query'

import { apiClient } from '@/lib/api/client'
import type { SampleWallet } from '@/lib/api/contract'
import { queryKeys } from '@/lib/query-keys'
import type { ViewMode } from '@/lib/view-mode'
import { setViewMode } from '@/lib/view-mode'

/**
 * The curated sample wallets from `GET /v1/sample-wallets`, persisted so Welcome can list them offline. Asking
 * for the list also makes the backend warm their portfolios, so a sample opened right after shows at once.
 */
export function useSampleWallets() {
  return useQuery({
    queryKey: queryKeys.sampleWallets(),
    queryFn: ({ signal }) => apiClient.getSampleWallets(signal).then((body) => body.wallets),
    meta: { persist: true },
  })
}

/** Opens a sample wallet read only; the root layout then shows the Portfolio tab. */
export function enterSampleWallet(wallet: SampleWallet) {
  setViewMode({ kind: 'sample', address: wallet.address, label: wallet.label })
}

export function isCurrentSample(mode: ViewMode | null, wallet: SampleWallet): boolean {
  return mode?.kind === 'sample' && mode.address === wallet.address
}
