import { router } from 'expo-router'
import { Chip } from 'heroui-native/chip'
import { useThemeColor } from 'heroui-native/hooks'
import { Switch } from 'heroui-native/switch'
import { Typography } from 'heroui-native/text'
import { Pressable, View } from 'react-native'

import { TokenIcon } from '@/components/token-icon'
import { useHoldingIcon } from '@/lib/holding-preview'
import type { AlarmRule } from '@/lib/api/contract'
import { formatChartTime } from '@/lib/format'
import { useNow } from '@/lib/use-now'
import { alarmLevelCopy, alarmRuleSentence, alarmsCopy } from '../alarms-copy'
import { snoozedUntil } from '../util/rule-settings'

type AlarmsUiRuleRowProps = {
  rule: AlarmRule
  /** What the switch shows: the saved value, or where a change on its way is going. */
  isEnabled: boolean
  isDisabled: boolean
  onToggle: (enabled: boolean) => void
}

/**
 * One armed rule: the token, what it watches for, how loud it is, whether it is paused, and its switch. The logo sits
 * at the top of the text (D-049); the switch stays centred on the row.
 */
export function AlarmsUiRuleRow({ rule, isEnabled, isDisabled, onToggle }: AlarmsUiRuleRowProps) {
  const ripple = useThemeColor('surface-tertiary')
  const iconUrl = useHoldingIcon(rule.mint)
  const now = useNow()
  const pausedUntil = snoozedUntil(rule, now)

  return (
    <View className="min-h-18 flex-row items-center">
      <Pressable
        accessibilityRole="button"
        android_ripple={{ color: ripple }}
        className="min-h-18 flex-1 flex-row items-start gap-3 py-3 pl-4"
        onPress={() => router.push({ pathname: '/token/[mint]', params: { mint: rule.mint } })}
      >
        <TokenIcon iconUrl={iconUrl} symbol={rule.symbol} />
        <View className="flex-1 gap-1">
          <View className="flex-row items-center gap-2">
            <Typography className="shrink" numberOfLines={1} weight="semibold">
              {rule.symbol}
            </Typography>
            <Chip
              className="rounded-full"
              color={rule.level === 'alarm' && isEnabled ? 'danger' : 'default'}
              size="sm"
              variant="soft"
            >
              <Chip.Label>{isEnabled ? alarmLevelCopy[rule.level].label : alarmsCopy.offState}</Chip.Label>
            </Chip>
          </View>
          <Typography color="muted" type="body-sm">
            {alarmRuleSentence(rule)}
          </Typography>
          {pausedUntil && isEnabled ? (
            <Typography className="text-warning" type="body-xs">
              {alarmsCopy.snoozedUntil(formatChartTime(pausedUntil, '24h'))}
            </Typography>
          ) : null}
        </View>
      </Pressable>
      <View className="px-4">
        <Switch
          accessibilityLabel={alarmsCopy.a11yRuleSwitch(rule.symbol)}
          isDisabled={isDisabled}
          isSelected={isEnabled}
          onSelectedChange={onToggle}
        />
      </View>
    </View>
  )
}
