import { Typography } from 'heroui-native/text'
import { cn } from 'heroui-native/utils'
import type { ReactNode } from 'react'
import { View } from 'react-native'
import { tv } from 'tailwind-variants'

import type { Grade } from '@/lib/api/contract'
import { valueCopy } from '@/lib/copy'
import { formatPercent, formatUsd } from '@/lib/format'
import { ExitMeter } from './exit-meter'
import { Money } from './money'
import { RollingMoney } from './rolling-money'

const card = tv({
  slots: {
    root: '',
    exit: 'text-foreground',
    paper: 'text-muted',
  },
  variants: {
    variant: {
      card: { root: 'rounded-3xl bg-surface p-4' },
      plain: { root: '' },
    },
    size: {
      hero: { exit: 'text-5xl leading-tight', paper: 'text-base' },
      section: { exit: 'text-3xl leading-tight', paper: 'text-base' },
    },
    dimmed: {
      true: { exit: 'opacity-60', paper: 'opacity-60' },
    },
  },
  defaultVariants: { size: 'hero', variant: 'card' },
})

// A gap that would print as "0.0 %" reads better as words.
const NEGLIGIBLE_GAP_PCT = 0.05

export type TwoNumberCardProps = {
  paperValueUsd: number | null | undefined
  exitValueUsd: number | null | undefined
  /** Leave it out where the gap does not apply (an alarm snapshot): the bar and the gap sentence are not drawn. */
  gapPct?: number | null
  /** Paper minus exit, computed by the backend (the app does no arithmetic on money). */
  gapUsd?: number | null
  grade?: Grade
  /** `hero` on the portfolio header, `section` inside a screen. */
  size?: 'hero' | 'section'
  /** `card` is a filled surface; `plain` sits directly on the page (the portfolio header). */
  variant?: 'card' | 'plain'
  /** Data older than 15 minutes is dimmed (DESIGN.md §7). */
  dimmed?: boolean
  /** Shown at the top right, level with the "Exit value" label (a grade chip, for example). */
  trailing?: ReactNode
  /** Roll the exit value's digits into place when it shows and when it changes (D-054). */
  rolling?: boolean
  className?: string
}

/** Exit value (loud), the gap as a bar, paper value (quiet), and the gap between them as a sentence. */
export function TwoNumberCard({
  paperValueUsd,
  exitValueUsd,
  gapPct,
  gapUsd,
  grade,
  size,
  variant,
  dimmed,
  trailing,
  rolling,
  className,
}: TwoNumberCardProps) {
  const styles = card({ size, variant, dimmed })
  const gapLine = gapSentence({ grade, gapPct, gapUsd, exitValueUsd })
  const hasExitValue = exitValueUsd !== null && exitValueUsd !== undefined && grade !== 'unpriced'
  const a11yLabel = hasExitValue
    ? valueCopy.a11yTwoNumbers(formatUsd(exitValueUsd), formatUsd(paperValueUsd), gapLine ?? '')
    : (gapLine ?? undefined)

  return (
    <View accessible accessibilityLabel={a11yLabel} className={cn(styles.root(), className)}>
      <View className="min-h-6 flex-row items-center justify-between gap-3">
        <Typography color="muted" type="body-sm">
          {valueCopy.exitValue}
        </Typography>
        {trailing}
      </View>
      {rolling ? (
        <RollingMoney className={styles.exit()} fit value={exitValueUsd} />
      ) : (
        <Money adjustsFontSizeToFit className={styles.exit()} numberOfLines={1} value={exitValueUsd} weight="bold" />
      )}
      {gapPct !== undefined ? <ExitMeter className="mt-3" gapPct={hasExitValue ? gapPct : null} grade={grade} /> : null}
      <View className="mt-3 flex-row items-baseline justify-between gap-3">
        <Typography color="muted" type="body-sm">
          {valueCopy.paperValue}
        </Typography>
        {variant === 'plain' ? (
          // On the portfolio header the paper value is set like its label, in bold (owner's request, D-054).
          <Money
            className={cn(dimmed && 'opacity-60')}
            color="muted"
            face="text"
            type="body-sm"
            value={paperValueUsd}
            weight="bold"
          />
        ) : (
          <Money className={styles.paper()} value={paperValueUsd} weight="medium" />
        )}
      </View>
      {gapLine ? (
        <Typography className="mt-3" type="body-sm" weight="medium">
          {gapLine}
        </Typography>
      ) : null}
      {hasExitValue ? (
        <Typography className="mt-0.5" color="muted" type="body-xs">
          {valueCopy.estimated}
        </Typography>
      ) : null}
    </View>
  )
}

/** The gap between the two numbers as a sentence, or what stands in for it when there is no exit value. */
export function gapSentence({
  grade,
  gapPct,
  gapUsd,
  exitValueUsd,
}: Pick<TwoNumberCardProps, 'grade' | 'gapPct' | 'gapUsd' | 'exitValueUsd'>): string | null {
  if (grade === 'no_exit') return valueCopy.noExit
  if (grade === 'unpriced' || exitValueUsd === null || exitValueUsd === undefined) return valueCopy.unpriced
  if (gapPct === null || gapPct === undefined) return null
  if (gapPct < NEGLIGIBLE_GAP_PCT) return valueCopy.leaveNothing
  const percent = formatPercent(gapPct)
  if (gapUsd === null || gapUsd === undefined) return valueCopy.leaveBehindPercent(percent)
  return valueCopy.leaveBehind(formatUsd(gapUsd), percent)
}
