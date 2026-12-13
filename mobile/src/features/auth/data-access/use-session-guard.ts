import { useQuery } from '@tanstack/react-query'
import { useToast } from 'heroui-native/toast'
import { useEffect } from 'react'

import { isApiError } from '@/lib/api/api-error'
import { apiClient } from '@/lib/api/client'
import { queryKeys } from '@/lib/query-keys'
import { clearSession, isSessionExpired, useSession } from '@/lib/session'
import { setViewMode, useViewMode } from '@/lib/view-mode'
import { authCopy } from '../auth-copy'

const SESSION_TOAST_ID = 'session-ended'

/**
 * Keeps owner mode honest after a restart: owner mode needs a stored session for the same address that has not
 * expired, and the server must still accept it (`GET /v1/me`). When either fails the app returns to Welcome with
 * a message. Being offline is not a failure — the last session stays until the server can be asked.
 */
export function useSessionGuard() {
  const mode = useViewMode()
  const session = useSession()
  const { toast } = useToast()
  const ownerAddress = mode?.kind === 'owner' ? mode.address : null
  const hasSession = ownerAddress !== null && session?.address === ownerAddress && !isSessionExpired(session)

  const me = useQuery({
    queryKey: queryKeys.me(ownerAddress ?? ''),
    queryFn: ({ signal }) => apiClient.getMe(signal),
    enabled: hasSession,
    staleTime: 5 * 60_000,
  })
  const rejected = isApiError(me.error) && me.error.kind === 'unauthorized'

  useEffect(() => {
    if (ownerAddress === null || (hasSession && !rejected)) return
    void clearSession()
    setViewMode(null)
    toast.show({
      id: SESSION_TOAST_ID,
      label: authCopy.sessionEndedTitle,
      description: authCopy.sessionEndedDescription,
      variant: 'warning',
    })
  }, [ownerAddress, hasSession, rejected, toast])
}
