import { useQuery } from '@tanstack/react-query'

import { apiClient } from '@/lib/api/client'
import { queryKeys } from '@/lib/query-keys'
import { isSessionExpired, useSession } from '@/lib/session'
import { useViewMode } from '@/lib/view-mode'

/**
 * The signed-in wallet's profile from `GET /v1/me`: `.skr` name, Seeker status and alarm slots. Only owner mode with
 * a live session for the same address asks; sign-in fills the cache with the profile the server just checked.
 */
export function useOwnerProfile() {
  const mode = useViewMode()
  const session = useSession()
  const ownerAddress = mode?.kind === 'owner' ? mode.address : null
  const hasSession = ownerAddress !== null && session?.address === ownerAddress && !isSessionExpired(session)

  const query = useQuery({
    queryKey: queryKeys.me(ownerAddress ?? ''),
    queryFn: ({ signal }) => apiClient.getMe(signal),
    enabled: hasSession,
    staleTime: 5 * 60_000,
  })
  return { ownerAddress, hasSession, query }
}
