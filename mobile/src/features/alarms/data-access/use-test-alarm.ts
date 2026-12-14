import { useMutation } from '@tanstack/react-query'
import { useToast } from 'heroui-native/toast'

import { isApiError } from '@/lib/api/api-error'
import { apiClient } from '@/lib/api/client'
import type { Portfolio } from '@/lib/api/contract'
import { apiErrorMessage } from '@/lib/copy'
import { queryClient } from '@/lib/query-client'
import { queryKeys } from '@/lib/query-keys'
import type { ViewMode } from '@/lib/view-mode'
import { alarmsCopy } from '../alarms-copy'
import { requestNotificationPermission, ringLocalTestAlarm } from './alarm-notifications'
import { registerPushDevice } from './push-device'
import { showRingingAlarm } from './use-alarm-notifications'

/** The wallet's largest holding from the cached portfolio, so a local test has a token to open. */
function testToken(address: string): { mint: string; symbol: string } | null {
  for (const [, portfolio] of queryClient.getQueriesData<Portfolio>({ queryKey: queryKeys.portfolios(address) })) {
    const top = portfolio?.holdings[0]
    if (top) return { mint: top.mint, symbol: top.symbol }
  }
  return null
}

function failureMessage(error: unknown): string {
  if (!isApiError(error)) return apiErrorMessage(error)
  const code = error.code ?? (error.kind === 'rate_limited' ? 'rate_limited' : undefined)
  return (code && alarmsCopy.testErrors[code]) || apiErrorMessage(error)
}

/**
 * The two test alarms of the Alarms tab (ARCHITECTURE.md §7): `remote` asks the server to push one to every phone of
 * the signed-in wallet, through FCM like a real alarm; `local` rings this phone at once, offline and in every mode.
 * Both ask for notification permission first.
 */
export function useTestAlarm(mode: ViewMode) {
  const { toast } = useToast()

  const remote = useMutation({
    mutationFn: async () => {
      if (!(await requestNotificationPermission())) return 'no_permission' as const
      // Make sure the server has this phone's current token before it sends.
      await registerPushDevice(mode.address)
      await apiClient.sendTestAlarm()
      return 'sent' as const
    },
    onSuccess: (result) => {
      if (result === 'sent') {
        toast.show({ label: alarmsCopy.testSent, description: alarmsCopy.testSentDescription, variant: 'success' })
      } else {
        toast.show({ label: alarmsCopy.testFailed, description: alarmsCopy.notificationsDenied, variant: 'warning' })
      }
    },
    onError: (error) => {
      toast.show({ label: alarmsCopy.testFailed, description: failureMessage(error), variant: 'danger' })
    },
  })

  const local = useMutation({
    mutationFn: async () => {
      if (!(await requestNotificationPermission())) return 'no_permission' as const
      const rang = await ringLocalTestAlarm(testToken(mode.address))
      if (rang) showRingingAlarm(rang)
      return 'rung' as const
    },
    onSuccess: (result) => {
      if (result === 'no_permission') {
        toast.show({ label: alarmsCopy.testFailed, description: alarmsCopy.notificationsDenied, variant: 'warning' })
      }
    },
    onError: (error) => {
      toast.show({ label: alarmsCopy.testFailed, description: apiErrorMessage(error), variant: 'danger' })
    },
  })

  return { remote, local }
}
