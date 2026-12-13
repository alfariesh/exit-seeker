import type { TypographyRootProps } from 'heroui-native/text'
import { Typography } from 'heroui-native/text'

import { formatUsd } from '@/lib/format'
import { amountFont, tabularNums } from './number-style'

export type MoneyProps = Omit<TypographyRootProps, 'children'> & {
  value: number | null | undefined
}

/** A USD amount, formatted by `formatUsd`, in the amount face. Unknown values render as an en dash. */
export function Money({ value, style, ...props }: MoneyProps) {
  return (
    <Typography {...props} style={[tabularNums, amountFont, style]}>
      {formatUsd(value)}
    </Typography>
  )
}
