import type { TypographyRootProps } from 'heroui-native/text'
import { Typography } from 'heroui-native/text'

import { formatChangePercent, formatGap, formatPercent } from '@/lib/format'
import { tabularNums } from './number-style'

export type PercentKind = 'plain' | 'change' | 'gap'

export type PercentProps = Omit<TypographyRootProps, 'children'> & {
  value: number | null | undefined
  /** `change` is always signed (`+3.0 %`), `gap` adds its label (`27.6 % gap`). */
  kind?: PercentKind
}

const formatters: Record<PercentKind, (value: number | null | undefined) => string> = {
  plain: (value) => formatPercent(value),
  change: formatChangePercent,
  gap: formatGap,
}

export function Percent({ value, kind = 'plain', style, ...props }: PercentProps) {
  return (
    <Typography {...props} style={[tabularNums, style]}>
      {formatters[kind](value)}
    </Typography>
  )
}
