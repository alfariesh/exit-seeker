import { useMutation, useQuery } from '@tanstack/react-query'

import { isApiError } from '@/lib/api/api-error'
import { apiClient } from '@/lib/api/client'
import type { AlarmEvent, AlarmRule, AlarmRuleCreate, AlarmRulesResponse, AlarmRuleUpdate } from '@/lib/api/contract'
import { apiErrorMessage } from '@/lib/copy'
import type { DataView } from '@/lib/data-view'
import { toDataView, withDevDataState } from '@/lib/data-view'
import { useDevDataState } from '@/lib/dev-data-state'
import { queryClient } from '@/lib/query-client'
import { useIsOnline } from '@/lib/query-network'
import { queryKeys } from '@/lib/query-keys'
import { isSessionExpired, useSession } from '@/lib/session'
import { useViewMode } from '@/lib/view-mode'
import { alarmsCopy } from '../alarms-copy'

/**
 * The wallet whose alarms can be read: the owner's, while a session exists. Alarms belong to an owner; watch and
 * sample wallets have none (ARCHITECTURE.md §3.3).
 */
function useAlarmOwner(): string | null {
  const mode = useViewMode()
  const session = useSession()
  if (mode?.kind !== 'owner' || !session || session.address !== mode.address || isSessionExpired(session)) return null
  return mode.address
}

/** The developer menu's forced "empty" state: no rules, but the wallet's real slot limit. */
function emptyRules(slotLimit: number): AlarmRulesResponse {
  return { rules: [], slotLimit, slotsUsed: 0 }
}

/**
 * Armed rules and the slot count of the signed-in wallet (`GET /v1/alarms`), or null in read-only modes. Persisted,
 * so a cold start offline still shows what is armed.
 */
export function useAlarmRulesView(): DataView<AlarmRulesResponse> | null {
  const owner = useAlarmOwner()
  const isOnline = useIsOnline()
  const devState = useDevDataState()
  const query = useQuery({
    queryKey: queryKeys.alarmRules(owner ?? ''),
    queryFn: ({ signal }) => apiClient.getAlarmRules(signal),
    enabled: owner !== null,
    meta: { persist: true },
  })
  if (owner === null) return null
  const view = toDataView({
    data: query.data,
    error: query.error,
    fetchStatus: query.fetchStatus,
    isOnline,
    updatedAt: query.dataUpdatedAt || undefined,
    refetch: query.refetch,
  })
  return withDevDataState(view, devState, emptyRules(query.data?.slotLimit ?? 0))
}

/** Fired alarms of the signed-in wallet, newest first (`GET /v1/alarms/history`), or null in read-only modes. */
export function useAlarmHistoryView(): DataView<AlarmEvent[]> | null {
  const owner = useAlarmOwner()
  const isOnline = useIsOnline()
  const devState = useDevDataState()
  const query = useQuery({
    queryKey: queryKeys.alarmHistory(owner ?? ''),
    queryFn: async ({ signal }) => (await apiClient.getAlarmHistory(signal)).events,
    enabled: owner !== null,
    meta: { persist: true },
  })
  if (owner === null) return null
  const view = toDataView({
    data: query.data,
    error: query.error,
    fetchStatus: query.fetchStatus,
    isOnline,
    updatedAt: query.dataUpdatedAt || undefined,
    refetch: query.refetch,
  })
  return withDevDataState(view, devState, [])
}

/** The rules on hand, for places that only mark armed tokens (the portfolio's bells). Empty while loading. */
export function useAlarmRules(): AlarmRule[] {
  const view = useAlarmRulesView()
  return view?.status === 'ready' ? view.data.rules : []
}

function replaceRule(address: string, rule: AlarmRule) {
  queryClient.setQueryData<AlarmRulesResponse>(queryKeys.alarmRules(address), (current) =>
    current ? { ...current, rules: current.rules.map((r) => (r.id === rule.id ? rule : r)) } : current,
  )
}

async function refreshRules(address: string) {
  await queryClient.invalidateQueries({ queryKey: queryKeys.alarmRules(address) })
}

/**
 * Arm, change, remove and snooze rules of the signed-in wallet. Each write updates the cached list at once and then
 * reloads it, so the slot count always comes from the server. The caller shows the error (`alarmRuleErrorMessage`).
 */
export function useAlarmRuleActions() {
  const owner = useAlarmOwner() ?? ''

  const create = useMutation({
    mutationFn: (body: AlarmRuleCreate) => apiClient.createAlarmRule(body),
    onSuccess: async (rule) => {
      queryClient.setQueryData<AlarmRulesResponse>(queryKeys.alarmRules(owner), (current) =>
        current ? { ...current, rules: [...current.rules, rule] } : current,
      )
      await refreshRules(owner)
    },
    // A refused write often means the list on screen is out of date (another phone, a removed rule).
    onError: () => refreshRules(owner),
  })

  const update = useMutation({
    mutationFn: ({ id, change }: { id: string; change: AlarmRuleUpdate }) => apiClient.updateAlarmRule(id, change),
    onSuccess: async (rule) => {
      replaceRule(owner, rule)
      await refreshRules(owner)
    },
    // A refused write often means the list on screen is out of date (another phone, a removed rule).
    onError: () => refreshRules(owner),
  })

  const remove = useMutation({
    mutationFn: async (id: string) => {
      await apiClient.deleteAlarmRule(id)
      return id
    },
    onSuccess: async (id) => {
      queryClient.setQueryData<AlarmRulesResponse>(queryKeys.alarmRules(owner), (current) =>
        current ? { ...current, rules: current.rules.filter((r) => r.id !== id) } : current,
      )
      await refreshRules(owner)
    },
    // A refused write often means the list on screen is out of date (another phone, a removed rule).
    onError: () => refreshRules(owner),
  })

  const snooze = useMutation({
    mutationFn: (id: string) => apiClient.snoozeAlarmRule(id),
    onSuccess: (rule) => replaceRule(owner, rule),
    onError: () => refreshRules(owner),
  })

  return { create, update, remove, snooze }
}

/** The sentence for a rule write that failed: the server's own reason for alarm errors, else the general one. */
export function alarmRuleErrorMessage(error: unknown): string {
  const code = isApiError(error) ? error.code : undefined
  return (code && alarmsCopy.ruleErrors[code]) || apiErrorMessage(error)
}
