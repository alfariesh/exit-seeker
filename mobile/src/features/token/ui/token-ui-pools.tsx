import { Separator } from 'heroui-native/separator'
import { Typography } from 'heroui-native/text'
import { Fragment } from 'react'
import { View } from 'react-native'

import { Money } from '@/components/money'
import { tabularNums } from '@/components/number-style'
import type { TokenPool } from '@/lib/fixtures/tokens'
import { formatPercent } from '@/lib/format'
import { tokenCopy } from '../token-copy'

/** The pools a sale would go through, largest first, with how much each could absorb. */
export function TokenUiPools({ pools }: { pools: TokenPool[] }) {
  if (pools.length === 0) {
    return (
      <View className="rounded-3xl bg-surface p-4">
        <Typography color="muted" type="body-sm">
          {tokenCopy.poolsEmpty}
        </Typography>
      </View>
    )
  }

  return (
    <View className="rounded-3xl bg-surface px-4 py-1">
      {pools.map((pool, index) => (
        <Fragment key={pool.address}>
          {index > 0 ? <Separator variant="thin" /> : null}
          <View className="min-h-14 flex-row items-center justify-between gap-3 py-2">
            <View className="flex-1 gap-0.5">
              <Typography numberOfLines={1} type="body-sm" weight="semibold">
                {pool.dexName}
              </Typography>
              <Typography color="muted" numberOfLines={1} type="body-xs">
                {pool.pairLabel}
              </Typography>
            </View>
            <View className="items-end gap-0.5">
              <Money type="body-sm" value={pool.sellSideUsd} weight="semibold" />
              <Typography color="muted" style={tabularNums} type="body-xs">
                {tokenCopy.poolShare(formatPercent(pool.sharePct))}
              </Typography>
            </View>
          </View>
        </Fragment>
      ))}
    </View>
  )
}
