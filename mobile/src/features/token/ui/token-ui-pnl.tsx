import { Typography } from 'heroui-native/text'
import type { ReactNode } from 'react'
import { View } from 'react-native'

import { ListDivider } from '@/components/list-divider'
import { Money } from '@/components/money'
import { Percent } from '@/components/percent'
import type { TokenPnl } from '@/lib/api/contract'
import { tokenCopy } from '../token-copy'

/** What the wallet paid and where it stands, as the backend reports it. Unknown fields read as an en dash. */
export function TokenUiPnl({ pnl, isUnavailable }: { pnl: TokenPnl | null; isUnavailable: boolean }) {
  if (isUnavailable || !pnl) {
    return (
      <View className="rounded-3xl bg-surface p-4">
        <Typography color="muted" type="body-sm">
          {isUnavailable ? tokenCopy.pnlUnavailable : tokenCopy.pnlEmpty}
        </Typography>
      </View>
    )
  }

  return (
    <View className="rounded-3xl bg-surface py-1">
      <Line label={tokenCopy.pnlCostBasis}>
        <Money type="body-sm" value={pnl.costBasisUsd} weight="semibold" />
      </Line>
      <ListDivider inset="full" />
      <Line label={tokenCopy.pnlUnrealized}>
        <Percent color="muted" kind="change" type="body-xs" value={pnl.unrealizedPct} />
        <Money type="body-sm" value={pnl.unrealizedUsd} weight="semibold" />
      </Line>
      <ListDivider inset="full" />
      <Line label={tokenCopy.pnlRealized}>
        <Money type="body-sm" value={pnl.realizedUsd} weight="semibold" />
      </Line>
    </View>
  )
}

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View accessible className="min-h-12 flex-row items-center justify-between gap-3 px-4 py-2">
      <Typography className="shrink" color="muted" type="body-sm">
        {label}
      </Typography>
      <View className="flex-row items-baseline gap-2">{children}</View>
    </View>
  )
}
