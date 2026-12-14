import { useToast } from 'heroui-native/toast'
import { useEffect } from 'react'

import { isApiError } from '@/lib/api/api-error'
import { clearSession } from '@/lib/session'
import { setViewMode } from '@/lib/view-mode'
import { authCopy } from '../auth-copy'
import { useOwnerProfile } from './use-owner-profile'

const SESSION_TOAST_ID = 'session-ended'

/**
 * Keeps owner mode honest after a restart: owner mode needs a stored session for the same address that has not
 * expired, and the server must still accept it (`GET /v1/me`). When either fails the app returns to Welcome with
 * a message. Being offline is not a failure — the last session stays until the server can be asked.
 */
export function useSessionGuard() {
  const { ownerAddress, hasSession, query: me } = useOwnerProfile()
  const { toast } = useToast()
  // Only the server's own "not signed in" (401) ends the session; a 403 can come from a network filter in between.
  const rejected = isApiError(me.error) && me.error.status === 401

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
