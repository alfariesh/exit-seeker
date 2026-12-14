import { router } from 'expo-router'
import { Button } from 'heroui-native/button'
import { Chip } from 'heroui-native/chip'
import { useThemeColor } from 'heroui-native/hooks'
import { Typography } from 'heroui-native/text'
import { useToast } from 'heroui-native/toast'
import { useEffect } from 'react'
import { ScrollView, View } from 'react-native'
import Animated, { useReducedMotion } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { CoinGeckoAttribution } from '@/components/coingecko-attribution'
import { EmptyState } from '@/components/empty-state'
import { Icon } from '@/components/icon/icon'
import { TimeAgo } from '@/components/time-ago'
import { TokenIcon } from '@/components/token-icon'
import { useHoldingIcon } from '@/lib/holding-preview'
import { TwoNumberCard } from '@/components/two-number-card'
import { apiErrorMessage } from '@/lib/copy'
import { enterUp } from '@/lib/motion'
import { queryClient } from '@/lib/query-client'
import { queryKeys } from '@/lib/query-keys'
import { isReadOnly, useViewMode } from '@/lib/view-mode'
import { haptics } from '@/lib/haptics'
import { alarmsCopy } from './alarms-copy'
import { rememberRingingAlarm, silenceAlarm, useRingingAlarm } from './data-access/alarm-notifications'
import { nativeRingingAlarm, releaseLockScreen, stopNativeAlarm, unlockPhone } from './data-access/native-alarm'
import { snoozeOnServer } from './data-access/snooze-on-server'

// The one attention-seeking animation in the app (DESIGN.md §7): a ring that swells out from the bell and fades.
const pulse = {
  from: { opacity: 0.5, transform: [{ scale: 1 }] },
  to: { opacity: 0, transform: [{ scale: 1.9 }] },
}

function leave() {
  // The lock screen comes back before any other screen of the app could show over it.
  void releaseLockScreen()
  if (router.canGoBack()) router.back()
  else router.replace('/')
}

/**
 * The full-screen alarm's own copy of this alarm, when the alarm opened the app (over the lock screen) before the
 * app had seen the push. Leaving the screen, by any way, stops the sound and gives the lock screen back.
 */
function useNativeAlarm(eventId: string) {
  useEffect(() => {
    const rung = nativeRingingAlarm()
    if (rung?.eventId === eventId) rememberRingingAlarm(rung)
    haptics.warning()
    return () => {
      stopNativeAlarm()
      void releaseLockScreen()
    }
  }, [eventId])
}

/**
 * The full-screen alarm (DESIGN.md §6.7) for an alarm that reached this phone. Every button stops the tone and the
 * speech and takes the notification away. Snooze also pauses the rule on the server for 15 minutes. Opened over the
 * lock screen, "Exit now" asks for the unlock first: selling must not start from a locked phone.
 */
export function AlarmsFeatureRinging({ eventId }: { eventId: string }) {
  const insets = useSafeAreaInsets()
  useNativeAlarm(eventId)
  const alarm = useRingingAlarm(eventId)
  const mode = useViewMode()
  const { toast } = useToast()
  const reduceMotion = useReducedMotion()
  const danger = useThemeColor('danger')

  if (!alarm) {
    return (
      <View className="flex-1 justify-center bg-background px-4" style={{ paddingBottom: insets.bottom }}>
        <EmptyState
          action={{ label: alarmsCopy.ringingDismiss, onPress: leave }}
          description={alarmsCopy.ringingGoneDescription}
          icon="bell"
          title={alarmsCopy.ringingGoneTitle}
        />
      </View>
    )
  }

  const { mint } = alarm
  const canExit = !isReadOnly(mode)
  // A test carries no numbers; it says in words that nothing happened instead.
  const hasNumbers = alarm.paperValueUsd !== null || alarm.exitValueUsd !== null

  return (
    <View className="flex-1 bg-background">
      <View className="absolute inset-0 bg-danger/15" />
      <ScrollView
        contentContainerClassName="grow justify-between gap-8 px-5"
        contentContainerStyle={{ paddingBottom: insets.bottom + 16, paddingTop: insets.top + 32 }}
      >
        <View className="items-center gap-6">
          <Animated.View className="size-24 items-center justify-center" entering={enterUp(0)}>
            {reduceMotion ? null : (
              <Animated.View
                className="absolute inset-0 rounded-full bg-danger"
                style={{
                  animationDuration: '1400ms',
                  animationIterationCount: 'infinite',
                  animationName: pulse,
                  animationTimingFunction: 'ease-out',
                }}
              />
            )}
            <View className="size-24 items-center justify-center rounded-full bg-danger/25">
              <Icon color={danger} name="bell" size={40} />
            </View>
          </Animated.View>
          <Animated.View className="items-center gap-3" entering={enterUp(1)}>
            <View className="flex-row flex-wrap items-center justify-center gap-2">
              {alarm.symbol ? (
                <>
                  <RingingTokenIcon mint={mint} symbol={alarm.symbol} />
                  <Typography className="text-xl" weight="semibold">
                    {alarm.symbol}
                  </Typography>
                </>
              ) : null}
              {alarm.type === 'test' ? (
                <Chip className="rounded-full" color="default" size="sm" variant="soft">
                  <Chip.Label>{alarmsCopy.ringingTest}</Chip.Label>
                </Chip>
              ) : null}
              {alarm.simulated ? (
                <Chip className="rounded-full" color="default" size="sm" variant="soft">
                  <Chip.Label>{alarmsCopy.simulated}</Chip.Label>
                </Chip>
              ) : null}
            </View>
            <Typography
              accessibilityLiveRegion="assertive"
              accessibilityRole="header"
              align="center"
              className="text-3xl leading-tight"
              weight="bold"
            >
              {alarm.headline}
            </Typography>
            {hasNumbers ? null : (
              <Typography align="center" color="muted">
                {alarm.message}
              </Typography>
            )}
            {/* The numbers are those of the moment it fired; an alarm opened later says how old they are. */}
            <TimeAgo
              align="center"
              color="muted"
              template={alarmsCopy.ringingFired}
              type="body-sm"
              value={alarm.firedAt}
            />
          </Animated.View>
          {hasNumbers ? (
            <Animated.View className="gap-2 self-stretch" entering={enterUp(2)}>
              <TwoNumberCard exitValueUsd={alarm.exitValueUsd} paperValueUsd={alarm.paperValueUsd} size="section" />
              <CoinGeckoAttribution />
            </Animated.View>
          ) : null}
        </View>
        <Animated.View className="gap-3" entering={enterUp(3)}>
          {mint ? (
            <Button
              onPress={async () => {
                haptics.primary()
                void silenceAlarm(alarm)
                if (!(await unlockPhone())) {
                  toast.show({
                    description: alarmsCopy.ringingUnlockToSellDescription,
                    label: alarmsCopy.ringingUnlockToSell,
                    variant: 'warning',
                  })
                  return
                }
                await releaseLockScreen()
                router.replace(
                  canExit
                    ? { pathname: '/exit/[mint]', params: { mint } }
                    : { pathname: '/token/[mint]', params: { mint } },
                )
              }}
              size="lg"
            >
              {canExit ? alarmsCopy.ringingExit : alarmsCopy.ringingViewToken}
            </Button>
          ) : null}
          <Button
            onPress={() => {
              void silenceAlarm(alarm)
              leave()
              // Only the owner's session may pause a rule; a read-only wallet and a test only silence the phone.
              snoozeOnServer(canExit ? alarm.ruleId : null)
                .then(async (result) => {
                  if (result === 'snoozed') {
                    toast.show({
                      description: alarmsCopy.ringingSnoozedDescription,
                      label: alarmsCopy.ringingSnoozed,
                      variant: 'default',
                    })
                    await queryClient.invalidateQueries({ queryKey: queryKeys.allAlarmRules() })
                  } else {
                    toast.show({
                      description: alarm.type === 'test' ? alarmsCopy.ringingSilencedTest : undefined,
                      label: alarmsCopy.ringingSilenced,
                      variant: 'default',
                    })
                  }
                })
                .catch((error: unknown) => {
                  toast.show({
                    description: alarmsCopy.ringingSnoozeFailed(apiErrorMessage(error)),
                    label: alarmsCopy.ringingSilenced,
                    variant: 'warning',
                  })
                })
            }}
            size="lg"
            variant="secondary"
          >
            {alarmsCopy.ringingSnooze}
          </Button>
          <Button
            onPress={() => {
              void silenceAlarm(alarm)
              leave()
            }}
            size="lg"
            variant="ghost"
          >
            {alarmsCopy.ringingDismiss}
          </Button>
        </Animated.View>
      </ScrollView>
    </View>
  )
}

/** The token's own icon when the wallet's portfolio is on the phone; an alarm carries none of its own. */
function RingingTokenIcon({ mint, symbol }: { mint: string | null; symbol: string }) {
  const iconUrl = useHoldingIcon(mint ?? '')
  return <TokenIcon iconUrl={iconUrl} size="sm" symbol={symbol} />
}
