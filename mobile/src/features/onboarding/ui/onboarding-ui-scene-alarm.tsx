import { useThemeColor } from 'heroui-native/hooks'
import { Typography } from 'heroui-native/text'
import { View } from 'react-native'
import Animated, { useReducedMotion } from 'react-native-reanimated'

import { Icon } from '@/components/icon/icon'
import { Money } from '@/components/money'
import { TokenIcon } from '@/components/token-icon'
import { formatPercent } from '@/lib/format'
import { onboardingCopy } from '../onboarding-copy'
import { OnboardingUiExampleChip } from './onboarding-ui-example-chip'

// The alarm's own pulse (DESIGN.md §7, the one attention-seeking animation), twice and half a beat apart, so the
// bell sends rings out like the full-screen alarm does.
const pulse = {
  from: { opacity: 0.45, transform: [{ scale: 1 }] },
  to: { opacity: 0, transform: [{ scale: 2.1 }] },
}
const PULSE_MS = 1800

/** Page 2: a ringing bell over a small copy of the full-screen alarm. */
export function OnboardingUiSceneAlarm() {
  const reduceMotion = useReducedMotion()
  const [danger, accentForeground] = useThemeColor(['danger', 'accent-foreground'])

  return (
    <View className="w-full items-center">
      <View className="size-24 items-center justify-center">
        {reduceMotion
          ? null
          : [0, PULSE_MS / 2].map((delay) => (
              <Animated.View
                className="absolute inset-0 rounded-full bg-danger"
                key={delay}
                style={{
                  animationDelay: `${delay}ms`,
                  animationDuration: `${PULSE_MS}ms`,
                  animationIterationCount: 'infinite',
                  animationName: pulse,
                  animationTimingFunction: 'ease-out',
                  opacity: 0,
                }}
              />
            ))}
        <View className="size-24 items-center justify-center rounded-full bg-danger/25">
          <Icon color={danger} name="bell" size={40} />
        </View>
      </View>

      <View className="mt-7 w-full max-w-80 gap-3 overflow-hidden rounded-3xl bg-surface p-4">
        <View className="absolute inset-0 bg-danger/10" />
        <View className="flex-row items-center gap-3">
          <TokenIcon iconUrl={null} size="sm" symbol={onboardingCopy.exampleSymbol} />
          <View className="flex-1">
            <Typography type="body-sm" weight="semibold">
              {onboardingCopy.exampleSymbol}
            </Typography>
            <Typography className="text-danger" type="body-xs" weight="medium">
              {onboardingCopy.alarmLabel}
            </Typography>
          </View>
          <OnboardingUiExampleChip />
        </View>
        <Typography className="text-lg leading-snug" weight="bold">
          {onboardingCopy.alarmHeadline(formatPercent(34))}
        </Typography>
        <View className="flex-row items-baseline justify-between gap-3">
          <Typography color="muted" type="body-sm">
            {onboardingCopy.alarmExitLabel}
          </Typography>
          <Money className="text-lg" value={1240} />
        </View>
        <View className="flex-row gap-2">
          <View className="h-10 flex-1 flex-row items-center justify-center gap-1.5 rounded-lg bg-accent px-2">
            <Icon color={accentForeground} name="swapVertical" size={16} />
            <Typography className="text-accent-foreground" numberOfLines={1} type="body-sm" weight="semibold">
              {onboardingCopy.alarmExitNow}
            </Typography>
          </View>
          <View className="h-10 flex-1 items-center justify-center rounded-lg bg-surface-secondary px-2">
            <Typography numberOfLines={1} type="body-sm" weight="medium">
              {onboardingCopy.alarmSnooze}
            </Typography>
          </View>
        </View>
      </View>
    </View>
  )
}
