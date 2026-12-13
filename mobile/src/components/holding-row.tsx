import Ionicons from '@expo/vector-icons/Ionicons'
import { useThemeColor } from 'heroui-native/hooks'
import { ListGroup } from 'heroui-native/list-group'
import { Skeleton } from 'heroui-native/skeleton'
import { Typography } from 'heroui-native/text'
import { View } from 'react-native'

import type { Grade } from '@/lib/api/contract'
import { gradeCopy, holdingCopy } from '@/lib/copy'
import { formatUsd } from '@/lib/format'
import { GradeChip } from './grade-chip'
import { Money } from './money'
import { TokenAmount } from './token-amount'
import { TokenIcon } from './token-icon'

// DESIGN.md §4: list rows have a fixed height of 72 dp (h-18).
export const HOLDING_ROW_HEIGHT = 72

export type HoldingRowProps = {
  symbol: string
  iconUrl: string | null
  balance: string
  paperValueUsd: number | null
  exitValueUsd: number | null
  grade: Grade
  /** Owner mode only: an alarm rule is armed for this token. */
  isArmed?: boolean
  onPress?: () => void
}

export function HoldingRow({
  symbol,
  iconUrl,
  balance,
  paperValueUsd,
  exitValueUsd,
  grade,
  isArmed,
  onPress,
}: HoldingRowProps) {
  const mutedColor = useThemeColor('muted')
  const label = holdingCopy.a11yRow(symbol, formatUsd(exitValueUsd), formatUsd(paperValueUsd), gradeCopy[grade])

  return (
    <ListGroup.Item
      accessibilityLabel={isArmed ? `${label}, ${holdingCopy.a11yArmed}` : label}
      accessibilityRole={onPress ? 'button' : undefined}
      className="h-18"
      disabled={!onPress}
      onPress={onPress}
    >
      <ListGroup.ItemPrefix>
        <TokenIcon iconUrl={iconUrl} symbol={symbol} />
      </ListGroup.ItemPrefix>
      <ListGroup.ItemContent className="gap-1">
        <View className="flex-row items-center gap-2">
          <Typography numberOfLines={1} truncate weight="semibold">
            {symbol}
          </Typography>
          {isArmed ? (
            <Ionicons
              accessibilityElementsHidden
              importantForAccessibility="no"
              color={mutedColor}
              name="notifications"
              size={14}
            />
          ) : null}
          <GradeChip grade={grade} />
        </View>
        <TokenAmount balance={balance} color="muted" numberOfLines={1} type="body-sm" />
      </ListGroup.ItemContent>
      <ListGroup.ItemSuffix>
        <View className="items-end gap-1">
          <Money value={exitValueUsd} weight="semibold" />
          <Money color="muted" type="body-sm" value={paperValueUsd} />
        </View>
      </ListGroup.ItemSuffix>
    </ListGroup.Item>
  )
}

/** The loading state of a holding row: same height, no spinner (DESIGN.md §4). */
export function HoldingRowSkeleton() {
  return (
    <View className="h-18 flex-row items-center gap-3 px-4">
      <Skeleton className="size-10 rounded-full" />
      <View className="flex-1 gap-2">
        <Skeleton className="h-4 w-24 rounded-md" />
        <Skeleton className="h-3 w-16 rounded-md" />
      </View>
      <View className="items-end gap-2">
        <Skeleton className="h-4 w-20 rounded-md" />
        <Skeleton className="h-3 w-14 rounded-md" />
      </View>
    </View>
  )
}
