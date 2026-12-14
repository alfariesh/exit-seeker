import { Typography } from 'heroui-native/text'
import { View } from 'react-native'

import { EXIT_ARC_HEIGHT, EXIT_ARC_WIDTH, ExitArc } from '@/components/exit-arc'
import { GradeChip } from '@/components/grade-chip'
import { Money } from '@/components/money'
import { gapSentence } from '@/components/two-number-card'
import { onboardingCopy } from '../onboarding-copy'
import { OnboardingUiExampleChip } from './onboarding-ui-example-chip'

// A fixed example, not data: the four values agree with each other (4,160 − 3,640 = 520, 12.5 % of 4,160).
const EXAMPLE = { paperValueUsd: 4160, exitValueUsd: 3640, gapUsd: 520, gapPct: 12.5, grade: 'tight' } as const

/** Page 1: the token screen's half-circle meter with the exit value inside it and the paper value under it. */
export function OnboardingUiSceneGap() {
  return (
    <View className="items-center">
      <View style={{ width: EXIT_ARC_WIDTH, height: EXIT_ARC_HEIGHT }}>
        <ExitArc gapPct={EXAMPLE.gapPct} grade={EXAMPLE.grade} />
        <View className="absolute inset-x-0 bottom-0 items-center gap-1 px-12">
          <Typography color="muted" numberOfLines={1} type="body-xs">
            {onboardingCopy.gapExitLabel}
          </Typography>
          <Money adjustsFontSizeToFit className="text-3xl" numberOfLines={1} value={EXAMPLE.exitValueUsd} />
        </View>
      </View>
      <View className="mt-5 items-center gap-3">
        <View className="flex-row items-baseline gap-2">
          <Typography color="muted" type="body-sm">
            {onboardingCopy.gapPaperLabel}
          </Typography>
          <Money color="muted" face="text" type="body" value={EXAMPLE.paperValueUsd} weight="medium" />
        </View>
        <Typography align="center" type="body-sm">
          {gapSentence(EXAMPLE)}
        </Typography>
        <View className="flex-row items-center gap-2">
          <GradeChip grade={EXAMPLE.grade} />
          <OnboardingUiExampleChip />
        </View>
      </View>
    </View>
  )
}
