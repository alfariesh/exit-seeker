import { ListGroup } from 'heroui-native/list-group'
import { Skeleton } from 'heroui-native/skeleton'
import { View } from 'react-native'

import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { ListDivider } from '@/components/list-divider'
import { OfflineBanner } from '@/components/offline-banner'
import { SettingRow } from '@/components/setting-row'
import type { SampleWallet } from '@/lib/api/contract'
import { apiErrorMessage } from '@/lib/copy'
import { useIsOnline } from '@/lib/query-network'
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
  const isOnline = useIsOnline()

  if (query.data === undefined) {
    // Offline, React Query pauses the request instead of failing it: say so rather than show skeletons for ever.
    if (query.fetchStatus === 'paused') {
      return <ErrorState isRetrying={false} message={samplesCopy.offline} onRetry={() => void query.refetch()} />
    }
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
      <View className="rounded-3xl bg-surface">
        <EmptyState description={samplesCopy.empty} icon="sampleWallets" title={samplesCopy.emptyTitle} />
      </View>
    )
  }

  return (
    <View className="gap-2">
      {/* Offline, the list on screen is the one kept from the last visit: say how old it is. */}
      {!isOnline ? <OfflineBanner updatedAt={query.dataUpdatedAt} /> : null}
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
    </View>
  )
}
