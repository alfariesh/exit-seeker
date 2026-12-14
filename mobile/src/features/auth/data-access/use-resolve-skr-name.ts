import { useMutation } from '@tanstack/react-query'

import { apiClient } from '@/lib/api/client'

/**
 * Looks a `.skr` name up on the backend when watch mode is submitted. Never cached: a name can change hands, so
 * each submit asks again.
 */
export function useResolveSkrName() {
  return useMutation({ mutationFn: (name: string) => apiClient.getSkrName(name) })
}
