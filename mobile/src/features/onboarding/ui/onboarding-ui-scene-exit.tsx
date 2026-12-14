import { useThemeColor } from 'heroui-native/hooks'
import { Typography } from 'heroui-native/text'
import { View } from 'react-native'

import { Icon } from '@/components/icon/icon'
import { Money } from '@/components/money'
import { Percent } from '@/components/percent'
import { TokenIcon } from '@/components/token-icon'
import { onboardingCopy } from '../onboarding-copy'
import { OnboardingUiExampleChip } from './onboarding-ui-example-chip'

/** Page 3: a small copy of the Exit screen's exact quote, ending in the wallet's confirm step. */
export function OnboardingUiSceneExit() {
  const [accent, accentForeground] = useThemeColor(['accent', 'accent-foreground'])

  return (
    <View className="w-full items-center gap-5">
      <View className="w-full max-w-80 gap-4 rounded-3xl bg-surface p-5">
        <View className="flex-row items-center gap-3">
          <TokenIcon iconUrl={null} size="sm" symbol={onboardingCopy.exampleSymbol} />
          <Typography className="flex-1" type="body-sm" weight="semibold">
            {onboardingCopy.quoteTitle(onboardingCopy.exampleSymbol)}
          </Typography>
          <OnboardingUiExampleChip />
        </View>
        <View className="gap-1">
          <Typography color="muted" type="body-xs">
            {onboardingCopy.quoteReceive}
          </Typography>
          <View className="flex-row items-baseline gap-2">
            <Money adjustsFontSizeToFit className="shrink text-3xl" numberOfLines={1} value={1212} />
            <Typography color="muted" type="body-sm" weight="medium">
              {onboardingCopy.quoteOutput}
            </Typography>
          </View>
        </View>
        <View className="gap-2">
          <View className="flex-row items-baseline justify-between gap-3">
            <Typography color="muted" type="body-sm">
              {onboardingCopy.quoteImpact}
            </Typography>
            <Percent type="body-sm" value={2.3} weight="medium" />
          </View>
          <View className="h-px bg-separator" />
          <View className="flex-row items-baseline justify-between gap-3">
            <Typography color="muted" type="body-sm">
              {onboardingCopy.quoteMinimum}
            </Typography>
            <Money face="text" type="body-sm" value={1200} weight="medium" />
          </View>
        </View>
        <View className="h-12 flex-row items-center justify-center gap-2 rounded-lg bg-accent px-3">
          <Icon color={accentForeground} name="wallet" size={18} />
          <Typography className="text-accent-foreground" numberOfLines={1} type="body-sm" weight="semibold">
            {onboardingCopy.quoteConfirm}
          </Typography>
        </View>
      </View>
      <View className="flex-row items-center gap-2">
        <Icon color={accent} name="shield" size={18} />
        <Typography color="muted" type="body-sm">
          {onboardingCopy.keysNote}
        </Typography>
      </View>
    </View>
  )
}
