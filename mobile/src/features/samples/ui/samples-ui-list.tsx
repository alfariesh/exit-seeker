import { ListGroup } from 'heroui-native/list-group'
import { Skeleton } from 'heroui-native/skeleton'
import { Typography } from 'heroui-native/text'
import { View } from 'react-native'

import { ErrorState } from '@/components/error-state'
import { ListDivider } from '@/components/list-divider'
import { SettingRow } from '@/components/setting-row'
import type { SampleWallet } from '@/lib/api/contract'
import { apiErrorMessage } from '@/lib/copy'
import { shortAddress } from '@/lib/solana-address'
import { useViewMode } from '@/lib/view-mode'
import { isCurrentSample, useSampleWallets } from '../data-access/use-sample-wallets'
import { samplesCopy } from '../samples-copy'

const SKELETON_ROWS = [0, 1, 2]

/**
 * The sample wallets as tappable rows, with their loading, error and empty states. A list already on the phone
 * stays on screen while it refreshes, also offline.
 */
export function SamplesUiList({ onPick }: { onPick: (wallet: SampleWallet) => void }) {
  const mode = useViewMode()
  const query = useSampleWallets()

  if (query.data === undefined) {
    if (query.isError) {
      return (
        <ErrorState
          isRetrying={query.isFetching}
          message={`${samplesCopy.loadFailed} ${apiErrorMessage(query.error)}`}
          onRetry={() => void query.refetch()}
        />
      )
    }
    return (
      <View accessibilityLabel={samplesCopy.sheetTitle} className="gap-3 rounded-3xl bg-surface p-4">
        {SKELETON_ROWS.map((row) => (
          <View className="gap-2" key={row}>
            <Skeleton className="h-4 w-32 rounded-md" />
            <Skeleton className="h-3 w-56 rounded-md" />
          </View>
        ))}
      </View>
    )
  }

  if (query.data.length === 0) {
    return (
      <Typography className="py-4" color="muted" type="body-sm">
        {samplesCopy.empty}
      </Typography>
    )
  }

  return (
    <ListGroup>
      {query.data.map((wallet, index) => {
        const isCurrent = isCurrentSample(mode, wallet)
        return (
          <View key={wallet.address}>
            {index > 0 ? <ListDivider inset="icon" /> : null}
            <SettingRow
              description={`${wallet.note} · ${shortAddress(wallet.address)}`}
              icon="sampleWallets"
              onPress={() => onPick(wallet)}
              title={wallet.label}
              trailing={isCurrent ? { kind: 'value', text: samplesCopy.current } : { kind: 'chevron' }}
            />
          </View>
        )
      })}
    </ListGroup>
  )
}
