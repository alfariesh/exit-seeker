import { useMutation } from '@tanstack/react-query'

import { apiClient } from '@/lib/api/client'
import type { ExitSubmitRequest } from '@/lib/api/contract'

/** Hands a signed exit to the backend (`POST /v1/exits/submit`), which has the aggregator land it. Never retried. */
export function useSubmitExit() {
  return useMutation({ mutationFn: (body: ExitSubmitRequest) => apiClient.submitExit(body), retry: false })
}
