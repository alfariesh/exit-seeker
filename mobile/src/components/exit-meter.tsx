import { cn } from 'heroui-native/utils'
import { View } from 'react-native'
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated'
import { tv } from 'tailwind-variants'

import type { Grade } from '@/lib/api/contract'

// The gap as a picture: the green part is what would come out through the exit, the coloured end is what would
// be left behind. A gap under one percent shows no second part at all. 24 dp tall with 4 dp corners (D-049).
const lost = tv({
  base: 'min-w-4 rounded-[4px]',
  variants: {
    grade: {
      liquid: 'bg-info',
      thin: 'bg-info',
      tight: 'bg-warning',
      trapped: 'bg-danger',
      no_exit: 'bg-danger',
      unpriced: 'bg-surface-tertiary',
    },
  },
})

const grow = {
  from: { transform: [{ scaleX: 0 }] },
  to: { transform: [{ scaleX: 1 }] },
}

export type ExitMeterProps = {
  /** 0..100 from the backend; null or undefined when there is no exit value. */
  gapPct: number | null | undefined
  /** Colours the part left behind; without it (a whole portfolio) that part is red. */
  grade?: Grade
  className?: string
}

export function ExitMeter({ gapPct, grade, className }: ExitMeterProps) {
  const reduceMotion = useReducedMotion()
  const isKnown = gapPct !== null && gapPct !== undefined && grade !== 'unpriced'
  // Widths only: the two parts share the bar in the proportion of the gap. No money is computed here.
  const gap = isKnown ? Math.min(100, Math.max(0, gapPct)) : 0
  const kept = 100 - gap

  return (
    <View
      accessibilityElementsHidden
      className={cn('h-6 overflow-hidden rounded-[4px] bg-surface-tertiary', className)}
      importantForAccessibility="no-hide-descendants"
    >
      {isKnown ? (
        <Animated.View
          className="flex-1 flex-row gap-0.5"
          style={
            reduceMotion
              ? undefined
              : {
                  animationName: grow,
                  animationDuration: '700ms',
                  animationTimingFunction: cubicBezier(0.22, 1, 0.36, 1),
                  transformOrigin: 'left',
                }
          }
        >
          {kept > 0 ? <View className="rounded-[4px] bg-accent" style={{ flex: kept }} /> : null}
          {gap >= 1 ? <View className={lost({ grade: grade ?? 'trapped' })} style={{ flex: gap }} /> : null}
        </Animated.View>
      ) : null}
    </View>
  )
}
