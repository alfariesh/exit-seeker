import { Chip } from 'heroui-native/chip'

import { tightLineBox } from '@/components/number-style'
import { onboardingCopy } from '../onboarding-copy'

/** Marks a picture of the introduction as an example: none of its numbers are live (CLAUDE.md, honest numbers). */
export function OnboardingUiExampleChip() {
  return (
    <Chip className="rounded-full" color="default" size="sm" variant="soft">
      <Chip.Label style={tightLineBox.xs}>{onboardingCopy.example}</Chip.Label>
    </Chip>
  )
}
