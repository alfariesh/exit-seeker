import { router } from 'expo-router'
import { Button } from 'heroui-native/button'
import { Chip } from 'heroui-native/chip'
import { useThemeColor } from 'heroui-native/hooks'
import { Typography } from 'heroui-native/text'
import { useToast } from 'heroui-native/toast'
import { ScrollView, View } from 'react-native'
import Animated, { useReducedMotion } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { CoinGeckoAttribution } from '@/components/coingecko-attribution'
import { EmptyState } from '@/components/empty-state'
import { Icon } from '@/components/icon/icon'
import { TokenIcon } from '@/components/token-icon'
import { TwoNumberCard } from '@/components/two-number-card'
import { enterUp } from '@/lib/motion'
import { isReadOnly, useViewMode } from '@/lib/view-mode'
import { alarmsCopy } from './alarms-copy'
import { useAlarmEvent } from './data-access/use-alarms'

// The one attention-seeking animation in the app (DESIGN.md §7): a ring that swells out from the bell and fades.
const pulse = {
  from: { opacity: 0.5, transform: [{ scale: 1 }] },
  to: { opacity: 0, transform: [{ scale: 1.9 }] },
}

function leave() {
  if (router.canGoBack()) router.back()
  else router.replace('/')
}

/** The full-screen alarm (DESIGN.md §6.7). Sound and speech join in Phase 4.5; the buttons already lead on. */
export function AlarmsFeatureRinging({ eventId }: { eventId: string }) {
  const insets = useSafeAreaInsets()
  const event = useAlarmEvent(eventId)
  const mode = useViewMode()
  const { toast } = useToast()
  const reduceMotion = useReducedMotion()
  const danger = useThemeColor('danger')

  if (!event) {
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

  const { mint } = event
  const canExit = !isReadOnly(mode)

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
            <View className="flex-row items-center gap-2">
              <TokenIcon iconUrl={null} size="sm" symbol={event.symbol} />
              <Typography className="text-xl" weight="semibold">
                {event.symbol}
              </Typography>
              {event.simulated ? (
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
              {event.headline}
            </Typography>
          </Animated.View>
          <Animated.View className="gap-2 self-stretch" entering={enterUp(2)}>
            <TwoNumberCard exitValueUsd={event.exitValueUsd} paperValueUsd={event.paperValueUsd} size="section" />
            <CoinGeckoAttribution />
          </Animated.View>
        </View>
        <Animated.View className="gap-3" entering={enterUp(3)}>
          <Button
            onPress={() =>
              router.replace(
                canExit
                  ? { pathname: '/exit/[mint]', params: { mint } }
                  : { pathname: '/token/[mint]', params: { mint } },
              )
            }
            size="lg"
          >
            {canExit ? alarmsCopy.ringingExit : alarmsCopy.ringingViewToken}
          </Button>
          <Button
            onPress={() => {
              toast.show({
                description: alarmsCopy.ringingSnoozedDescription,
                label: alarmsCopy.ringingSnoozed,
                variant: 'default',
              })
              leave()
            }}
            size="lg"
            variant="secondary"
          >
            {alarmsCopy.ringingSnooze}
          </Button>
          <Button onPress={leave} size="lg" variant="ghost">
            {alarmsCopy.ringingDismiss}
          </Button>
        </Animated.View>
      </ScrollView>
    </View>
  )
}
