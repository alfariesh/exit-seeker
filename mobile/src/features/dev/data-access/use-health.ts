import { useQuery } from '@tanstack/react-query'

import { apiClient } from '@/lib/api/client'
import { queryKeys } from '@/lib/query-keys'

export function useHealth() {
  return useQuery({
    queryKey: queryKeys.health(),
    queryFn: ({ signal }) => apiClient.getHealth(signal),
    // Persisted so the diagnostics screen can show the last known check after a cold start offline.
    meta: { persist: true },
  })
}
