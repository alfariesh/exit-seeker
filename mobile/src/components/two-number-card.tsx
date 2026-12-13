import { Card } from 'heroui-native/card'
import { Typography } from 'heroui-native/text'
import { View } from 'react-native'
import { tv } from 'tailwind-variants'

import type { Grade } from '@/lib/api/contract'
import { valueCopy } from '@/lib/copy'
import { formatPercent, formatUsd } from '@/lib/format'
import { Money } from './money'

const card = tv({
  slots: {
    paper: 'text-muted',
    exit: 'text-foreground',
  },
  variants: {
    size: {
      hero: { paper: 'text-lg', exit: 'text-5xl leading-tight' },
      section: { paper: 'text-base', exit: 'text-2xl' },
    },
    dimmed: {
      true: { exit: 'opacity-60', paper: 'opacity-60' },
    },
  },
  defaultVariants: { size: 'hero' },
})

export type TwoNumberCardProps = {
  paperValueUsd: number | null | undefined
  exitValueUsd: number | null | undefined
  gapPct: number | null | undefined
  /** Paper minus exit, computed by the backend (the app does no arithmetic on money). */
  gapUsd?: number | null
  grade?: Grade
  /** `hero` on the portfolio header, `section` inside a screen. */
  size?: 'hero' | 'section'
  /** Data older than 15 minutes is dimmed (DESIGN.md §7). */
  dimmed?: boolean
  className?: string
}

/** Paper value (quiet) above exit value (loud), and the gap between them as a sentence. */
export function TwoNumberCard({
  paperValueUsd,
  exitValueUsd,
  gapPct,
  gapUsd,
  grade,
  size,
  dimmed,
  className,
}: TwoNumberCardProps) {
  const styles = card({ size, dimmed })
  const gapLine = gapSentence({ grade, gapPct, gapUsd, exitValueUsd })
  const hasExitValue = exitValueUsd !== null && exitValueUsd !== undefined && grade !== 'unpriced'
  const a11yLabel = hasExitValue
    ? valueCopy.a11yTwoNumbers(formatUsd(exitValueUsd), formatUsd(paperValueUsd), gapLine)
    : gapLine

  return (
    <Card accessible accessibilityLabel={a11yLabel} className={className}>
      <View className="gap-1">
        <View className="flex-row items-baseline justify-between gap-3">
          <Typography color="muted" type="body-sm">
            {valueCopy.paperValue}
          </Typography>
          <Money className={styles.paper()} value={paperValueUsd} weight="medium" />
        </View>
        <Typography color="muted" type="body-sm">
          {valueCopy.exitValue}
        </Typography>
        <Money className={styles.exit()} numberOfLines={1} adjustsFontSizeToFit value={exitValueUsd} weight="bold" />
        {hasExitValue ? (
          <Typography color="muted" type="body-xs">
            {valueCopy.estimated}
          </Typography>
        ) : null}
      </View>
      <Typography className="mt-3" type="body-sm" weight="medium">
        {gapLine}
      </Typography>
    </Card>
  )
}

function gapSentence({
  grade,
  gapPct,
  gapUsd,
  exitValueUsd,
}: Pick<TwoNumberCardProps, 'grade' | 'gapPct' | 'gapUsd' | 'exitValueUsd'>): string {
  if (grade === 'no_exit') return valueCopy.noExit
  if (grade === 'unpriced' || exitValueUsd === null || exitValueUsd === undefined) return valueCopy.unpriced
  const percent = formatPercent(gapPct)
  if (gapUsd === null || gapUsd === undefined) return valueCopy.leaveBehindPercent(percent)
  return valueCopy.leaveBehind(formatUsd(gapUsd), percent)
}
