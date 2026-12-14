import { useThemeColor } from 'heroui-native/hooks'
import { Skeleton } from 'heroui-native/skeleton'
import { Typography } from 'heroui-native/text'
import { cn } from 'heroui-native/utils'
import { Pressable, View } from 'react-native'
import Animated from 'react-native-reanimated'

import type { Grade } from '@/lib/api/contract'
import { gradeCopy, holdingCopy } from '@/lib/copy'
import { formatUsd } from '@/lib/format'
import { sharedMove, sharedScaleMove } from '@/lib/motion'
import { GradeChip } from './grade-chip'
import { Icon } from './icon/icon'
import { Money } from './money'
import { tightLineBox } from './number-style'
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
  /** Tags that let the icon, the symbol, the grade chip and the two amounts travel to the token screen (see
   * `lib/motion.ts`). */
  sharedTags?: { icon: string; grade: string; symbol: string; exit: string; paper: string }
  className?: string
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
  sharedTags,
  className,
}: HoldingRowProps) {
  const [mutedColor, rippleColor] = useThemeColor(['muted', 'surface-tertiary'])
  const label = holdingCopy.a11yRow(symbol, formatUsd(exitValueUsd), formatUsd(paperValueUsd), gradeCopy[grade])

  return (
    // The native ripple is the press feedback: it costs no JS work, and it does not dim the icon and the chip
    // that travel to the next screen (an opacity change would show twice during that move).
    <Pressable
      accessibilityLabel={isArmed ? `${label}, ${holdingCopy.a11yArmed}` : label}
      accessibilityRole={onPress ? 'button' : undefined}
      android_ripple={{ color: rippleColor }}
      className={cn('h-18 flex-row items-center gap-3 px-4', className)}
      disabled={!onPress}
      onPress={onPress}
    >
      <TokenIcon iconUrl={iconUrl} sharedTag={sharedTags?.icon} symbol={symbol} />
      <View className="flex-1 gap-1">
        <View className="flex-row items-center gap-2">
          <Animated.View
            className="shrink"
            sharedTransitionStyle={sharedTags ? sharedScaleMove : undefined}
            sharedTransitionTag={sharedTags?.symbol}
          >
            <Typography numberOfLines={1} style={tightLineBox.body} weight="semibold">
              {symbol}
            </Typography>
          </Animated.View>
          {isArmed ? <Icon color={mutedColor} name="bell" size={14} /> : null}
          <Animated.View
            sharedTransitionStyle={sharedTags ? sharedMove : undefined}
            sharedTransitionTag={sharedTags?.grade}
          >
            <GradeChip grade={grade} />
          </Animated.View>
        </View>
        <TokenAmount balance={balance} color="muted" numberOfLines={1} type="body-sm" />
      </View>
      <View className="items-end gap-1">
        {/* Same line box as the symbol, so both columns keep their two lines level. */}
        <Animated.View
          sharedTransitionStyle={sharedTags ? sharedScaleMove : undefined}
          sharedTransitionTag={sharedTags?.exit}
        >
          <Money numberOfLines={1} style={tightLineBox.body} value={exitValueUsd} weight="semibold" />
        </Animated.View>
        {/* The paper value is set like the balance beside it, so the second line reads as one style (D-049). */}
        <Animated.View
          sharedTransitionStyle={sharedTags ? sharedScaleMove : undefined}
          sharedTransitionTag={sharedTags?.paper}
        >
          <Money color="muted" face="text" numberOfLines={1} type="body-sm" value={paperValueUsd} />
        </Animated.View>
      </View>
    </Pressable>
  )
}

/** The loading state of a holding row: same height, no spinner (DESIGN.md §4). */
export function HoldingRowSkeleton() {
  return (
    <View className="h-18 flex-row items-center gap-3 px-4">
      <Skeleton className="size-10 rounded-xl" />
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
