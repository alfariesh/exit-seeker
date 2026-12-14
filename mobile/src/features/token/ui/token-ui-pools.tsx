import { Typography } from 'heroui-native/text'
import { Fragment } from 'react'
import { View } from 'react-native'

import { ListDivider } from '@/components/list-divider'
import { Money } from '@/components/money'
import { tabularNums } from '@/components/number-style'
import type { TokenPool } from '@/lib/api/contract'
import { formatPercent } from '@/lib/format'
import { tokenCopy } from '../token-copy'

/** The pools a sale would go through, largest first, with how much each could pay out. */
export function TokenUiPools({ pools, isUnavailable }: { pools: TokenPool[]; isUnavailable: boolean }) {
  if (isUnavailable || pools.length === 0) {
    return (
      <View className="rounded-3xl bg-surface p-4">
        <Typography color="muted" type="body-sm">
          {isUnavailable ? tokenCopy.poolsUnavailable : tokenCopy.poolsEmpty}
        </Typography>
      </View>
    )
  }

  return (
    <View className="rounded-3xl bg-surface py-1">
      {pools.map((pool, index) => (
        <Fragment key={pool.address}>
          {index > 0 ? <ListDivider inset="full" /> : null}
          <View accessible className="min-h-14 flex-row items-center justify-between gap-3 px-4 py-2">
            <View className="flex-1 gap-0.5">
              <Typography numberOfLines={1} type="body-sm" weight="semibold">
                {pool.dexName}
              </Typography>
              <Typography color="muted" numberOfLines={1} type="body-xs">
                {pool.confidence === 'low' ? `${pool.pairLabel} · ${tokenCopy.poolRough}` : pool.pairLabel}
              </Typography>
            </View>
            <View className="items-end gap-0.5">
              <Money type="body-sm" value={pool.sellSideUsd} weight="semibold" />
              <Typography color="muted" style={tabularNums} type="body-xs">
                {pool.sharePct === null ? tokenCopy.poolNotUsed : tokenCopy.poolShare(formatPercent(pool.sharePct))}
              </Typography>
            </View>
          </View>
        </Fragment>
      ))}
    </View>
  )
}
