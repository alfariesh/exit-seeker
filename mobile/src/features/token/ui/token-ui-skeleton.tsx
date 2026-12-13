import { Skeleton } from 'heroui-native/skeleton'
import { View } from 'react-native'

const ROWS = [0, 1, 2, 3]

/** The loading state of the token screen: the position card and the first rows of the "Why" list. */
export function TokenUiSkeleton() {
  return (
    <View className="gap-6">
      <View className="gap-3 rounded-3xl bg-surface p-4">
        <Skeleton className="h-4 w-20 rounded-md" />
        <Skeleton className="h-9 w-40 rounded-xl" />
        <Skeleton className="h-1.5 w-full rounded-full" />
        <Skeleton className="h-4 w-full rounded-md" />
        <Skeleton className="h-4 w-52 rounded-md" />
      </View>
      <View className="gap-4 rounded-3xl bg-surface p-4">
        {ROWS.map((row) => (
          <View className="flex-row items-center gap-3" key={row}>
            <Skeleton className="size-5 rounded-md" />
            <Skeleton className="h-4 flex-1 rounded-md" />
          </View>
        ))}
      </View>
      <Skeleton className="h-48 w-full rounded-3xl" />
    </View>
  )
}
