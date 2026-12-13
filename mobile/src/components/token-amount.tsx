import type { TypographyRootProps } from 'heroui-native/text'
import { Typography } from 'heroui-native/text'

import { formatTokenAmount } from '@/lib/format'
import { tabularNums } from './number-style'

export type TokenAmountProps = Omit<TypographyRootProps, 'children'> & {
  /** Full-precision decimal string from the backend. */
  balance: string | null | undefined
  symbol?: string | null
}

export function TokenAmount({ balance, symbol, style, ...props }: TokenAmountProps) {
  return (
    <Typography {...props} style={[tabularNums, style]}>
      {formatTokenAmount(balance, symbol)}
    </Typography>
  )
}
