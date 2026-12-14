import { useQuery } from '@tanstack/react-query'

import { apiClient } from '@/lib/api/client'
import { queryKeys } from '@/lib/query-keys'

const POLL_MS = 2_000

/**
 * The on-chain status of a sent exit (`GET /v1/exits/:signature`), asked every 2 s until it is confirmed or failed,
 * or until the network still does not know it after `deadline` (it can no longer land then).
 * Offline, React Query pauses it and resumes on reconnect, so a lost connection never ends the check by itself.
 */
export function useExitStatus(signature: string | null, deadline: number) {
  return useQuery({
    queryKey: queryKeys.exitStatus(signature ?? ''),
    queryFn: ({ signal }) => apiClient.getExitStatus(signature ?? '', signal),
    enabled: signature !== null,
    gcTime: 0,
    refetchInterval: (query) => {
      const status = query.state.data?.status
      if (status === 'confirmed' || status === 'failed') return false
      return status === 'not_found' && Date.now() > deadline ? false : POLL_MS
    },
    // Keep asking while the network is unsure; a failed request is not a failed sale.
    retry: true,
    retryDelay: POLL_MS,
  })
}
