import type { TypographyRootProps } from 'heroui-native/text'
import { Typography } from 'heroui-native/text'

import { formatUsd } from '@/lib/format'
import { amountFont, tabularNums } from './number-style'

export type MoneyProps = Omit<TypographyRootProps, 'children'> & {
  value: number | null | undefined
  /**
   * `amount` (default) sets it in Zen Dots; `text` in Inter, for a secondary amount that sits under or beside
   * other secondary text in Inter, such as a holding row's paper value under the balance (D-049).
   */
  face?: 'amount' | 'text'
}

/** A USD amount, formatted by `formatUsd`. Unknown values render as an en dash. */
export function Money({ value, face = 'amount', style, ...props }: MoneyProps) {
  return (
    <Typography {...props} style={[tabularNums, face === 'amount' ? amountFont : undefined, style]}>
      {formatUsd(value)}
    </Typography>
  )
}
