import { router } from 'expo-router'
import { Chip } from 'heroui-native/chip'
import { useThemeColor } from 'heroui-native/hooks'
import { Typography } from 'heroui-native/text'
import { Pressable, View } from 'react-native'

import { firstLineTextOffset } from '@/components/first-line'
import { TimeAgo } from '@/components/time-ago'
import { TokenIcon } from '@/components/token-icon'
import { useHoldingIcon } from '@/lib/holding-preview'
import type { AlarmEvent } from '@/lib/api/contract'
import { alarmsCopy } from '../alarms-copy'

/** One fired alarm in the history. Opens the token it was about. Logo and time sit at the top (D-049). */
export function AlarmsUiEventRow({ event }: { event: AlarmEvent }) {
  const ripple = useThemeColor('surface-tertiary')
  const iconUrl = useHoldingIcon(event.mint)

  return (
    <Pressable
      accessibilityRole="button"
      android_ripple={{ color: ripple }}
      className="min-h-18 flex-row items-start gap-3 px-4 py-3"
      onPress={() => router.push({ pathname: '/token/[mint]', params: { mint: event.mint } })}
    >
      <TokenIcon iconUrl={iconUrl} symbol={event.symbol} />
      <View className="flex-1 gap-1">
        <View className="flex-row items-center gap-2">
          <Typography className="shrink" numberOfLines={1} weight="semibold">
            {event.symbol}
          </Typography>
          {event.simulated ? (
            <Chip className="rounded-full" color="default" size="sm" variant="soft">
              <Chip.Label>{alarmsCopy.simulated}</Chip.Label>
            </Chip>
          ) : null}
        </View>
        <Typography type="body-sm">{event.headline}</Typography>
      </View>
      <TimeAgo color="muted" style={firstLineTextOffset('bodyXs')} type="body-xs" value={event.firedAt} />
    </Pressable>
  )
}
