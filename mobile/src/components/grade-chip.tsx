import type { ChipColor, ChipSize, ChipVariant } from 'heroui-native/chip'
import { Chip } from 'heroui-native/chip'
import { cn } from 'heroui-native/utils'
import { tv } from 'tailwind-variants'

import type { Grade } from '@/lib/api/contract'
import { gradeCopy } from '@/lib/copy'

import { tightLineBox } from './number-style'

// DESIGN.md §2 "Grade colours": the only place a status colour is allowed.
const chipStyle: Record<Grade, { variant: ChipVariant; color: ChipColor }> = {
  liquid: { variant: 'soft', color: 'success' },
  thin: { variant: 'soft', color: 'default' },
  tight: { variant: 'soft', color: 'warning' },
  trapped: { variant: 'soft', color: 'danger' },
  no_exit: { variant: 'primary', color: 'danger' },
  unpriced: { variant: 'soft', color: 'default' },
}

const gradeLabel = tv({
  variants: {
    grade: {
      liquid: '',
      thin: 'text-info',
      tight: '',
      trapped: '',
      no_exit: '',
      unpriced: 'text-muted',
    },
  },
})

export type GradeChipProps = {
  grade: Grade
  size?: ChipSize
  className?: string
}

export function GradeChip({ grade, size = 'sm', className }: GradeChipProps) {
  const { variant, color } = chipStyle[grade]
  return (
    // Pill-shaped like a badge, whatever the theme radius (D-026).
    <Chip className={cn('rounded-full', className)} color={color} size={size} variant={variant}>
      <Chip.Label className={gradeLabel({ grade })} style={tightLineBox.xs}>
        {gradeCopy[grade]}
      </Chip.Label>
    </Chip>
  )
}
