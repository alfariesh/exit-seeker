import { useStore } from '@nanostores/react'
import { useMutation } from '@tanstack/react-query'
import { Button } from 'heroui-native/button'
import { useThemeColor } from 'heroui-native/hooks'
import { Spinner } from 'heroui-native/spinner'
import { Typography } from 'heroui-native/text'
import { useToast } from 'heroui-native/toast'
import { View } from 'react-native'
import { z } from 'zod'

import { Icon } from '@/components/icon/icon'
import type { Holding } from '@/lib/api/contract'
import { persistentAtom } from '@/lib/storage'
import { haptics } from '@/lib/haptics'
import { alarmsCopy } from './alarms-copy'
import { requestNotificationPermission } from './data-access/alarm-notifications'
import { alarmRuleErrorMessage, useAlarmRuleActions, useAlarmRulesView } from './data-access/use-alarms'
import { offerHoldings, ruleSettings } from './util/rule-settings'

// Wallets that have answered the offer on this phone, either way. It is made once (PRODUCT.md §8).
const $answered = persistentAtom<string[]>('arm-offer-answered', z.array(z.string()), [])

function markAnswered(address: string) {
  const current = $answered.get()
  if (!current.includes(address)) $answered.set([...current, address])
}

function joinSymbols(symbols: string[]): string {
  if (symbols.length <= 1) return symbols.join('')
  return alarmsCopy.listAnd(symbols.slice(0, -1).join(', '), symbols[symbols.length - 1] ?? '')
}

/**
 * The first-run offer on the portfolio (PRODUCT.md §6.5, §8): one confirmation arms a liquidity alarm at the
 * product default on each of the top holdings, after asking for notification permission. Shown to a signed-in
 * owner with no rules yet; nothing is armed until the user confirms.
 */
export function AlarmsFeatureArmOffer({ address, holdings }: { address: string; holdings: readonly Holding[] }) {
  const { toast } = useToast()
  const accent = useThemeColor('accent')
  const answered = useStore($answered)
  const view = useAlarmRulesView()
  const { create } = useAlarmRuleActions()
  const ready = view?.status === 'ready' ? view.data : null
  const picks = ready && ready.rules.length === 0 ? offerHoldings(holdings, ready.slotLimit - ready.slotsUsed) : []

  const arm = useMutation({
    mutationFn: async (targets: readonly Holding[]) => {
      const notificationsOn = await requestNotificationPermission()
      const { thresholdPct, windowMin } = ruleSettings.liquidity_drop
      let armed = 0
      let lastError: unknown = null
      // One at a time: every rule may take a slot, and the server answers each with the fresh count.
      for (const holding of targets) {
        try {
          await create.mutateAsync({
            mint: holding.mint,
            type: 'liquidity_drop',
            thresholdPct,
            windowMin,
            level: 'alarm',
          })
          armed += 1
        } catch (error) {
          lastError = error
        }
      }
      return { armed, wanted: targets.length, notificationsOn, lastError }
    },
    onSuccess: ({ armed, wanted, notificationsOn, lastError }) => {
      if (armed === 0) {
        // Nothing was armed: the offer stays, so it can be tried again.
        toast.show({
          label: alarmsCopy.ruleSaveFailed,
          description: alarmRuleErrorMessage(lastError),
          variant: 'danger',
        })
        return
      }
      markAnswered(address)
      toast.show({
        label: armed === wanted ? alarmsCopy.offerDone(armed) : alarmsCopy.offerPartial(armed, wanted),
        description: notificationsOn
          ? lastError
            ? alarmRuleErrorMessage(lastError)
            : undefined
          : alarmsCopy.offerNoNotifications,
        variant: armed === wanted && notificationsOn ? 'success' : 'warning',
      })
    },
  })

  // While arming, the first saved rule already ends the offer's conditions; keep it on screen until it is done.
  const shown = arm.isPending ? arm.variables : picks
  if (!arm.isPending && (answered.includes(address) || picks.length === 0)) return null

  return (
    <View className="gap-4 rounded-3xl bg-surface p-4">
      <View className="flex-row gap-3">
        <Icon color={accent} name="bell" size={22} />
        <View className="flex-1 gap-1">
          <Typography weight="semibold">{alarmsCopy.offerTitle(shown.length)}</Typography>
          <Typography color="muted" type="body-sm">
            {alarmsCopy.offerDescription(joinSymbols(shown.map((holding) => holding.symbol)))}
          </Typography>
        </View>
      </View>
      <View className="gap-2">
        <Button
          accessibilityLabel={alarmsCopy.offerConfirm}
          isDisabled={arm.isPending}
          onPress={() => {
            haptics.primary()
            arm.mutate(picks)
          }}
          variant="primary"
        >
          {arm.isPending ? <Spinner size="sm" /> : alarmsCopy.offerConfirm}
        </Button>
        <Button isDisabled={arm.isPending} onPress={() => markAnswered(address)} size="sm" variant="ghost">
          {alarmsCopy.offerLater}
        </Button>
      </View>
    </View>
  )
}
