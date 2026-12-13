import { Skeleton } from 'heroui-native/skeleton'
import { View } from 'react-native'

import { HoldingRowSkeleton } from '@/components/holding-row'

const ROWS = [0, 1, 2, 3, 4, 5]

/** The loading state: the hero numbers and six rows, in the places the real ones take (DESIGN.md §6.3). */
export function PortfolioUiHeroSkeleton() {
  return (
    <View className="gap-3">
      <Skeleton className="h-4 w-20 rounded-md" />
      <Skeleton className="h-12 w-48 rounded-xl" />
      <Skeleton className="h-1.5 w-full rounded-full" />
      <Skeleton className="h-4 w-full rounded-md" />
      <Skeleton className="h-4 w-56 rounded-md" />
    </View>
  )
}

export function PortfolioUiRowsSkeleton() {
  return (
    <View className="overflow-hidden rounded-3xl bg-surface">
      {ROWS.map((row) => (
        <HoldingRowSkeleton key={row} />
      ))}
    </View>
  )
}
