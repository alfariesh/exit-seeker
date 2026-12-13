import { router } from 'expo-router'
import { Chip } from 'heroui-native/chip'
import { useThemeColor } from 'heroui-native/hooks'
import { Switch } from 'heroui-native/switch'
import { Typography } from 'heroui-native/text'
import { useState } from 'react'
import { Pressable, View } from 'react-native'

import { TokenIcon } from '@/components/token-icon'
import type { AlarmRule } from '@/lib/api/contract'
import { alarmLevelCopy, alarmRuleSentence, alarmsCopy } from '../alarms-copy'

/** One armed rule: the token, what it watches for, how loud it is, and its switch. */
export function AlarmsUiRuleRow({ rule }: { rule: AlarmRule }) {
  const ripple = useThemeColor('surface-tertiary')
  // On-screen only until rules are saved on the server (Phase 4.2).
  const [isEnabled, setIsEnabled] = useState(rule.enabled)

  return (
    <View className="min-h-18 flex-row items-center">
      <Pressable
        accessibilityRole="button"
        android_ripple={{ color: ripple }}
        className="min-h-18 flex-1 flex-row items-center gap-3 py-3 pl-4"
        onPress={() => router.push({ pathname: '/token/[mint]', params: { mint: rule.mint } })}
      >
        <TokenIcon iconUrl={null} symbol={rule.symbol} />
        <View className="flex-1 gap-1">
          <View className="flex-row items-center gap-2">
            <Typography numberOfLines={1} weight="semibold">
              {rule.symbol}
            </Typography>
            <Chip
              className="rounded-full"
              color={rule.level === 'alarm' ? 'danger' : 'default'}
              size="sm"
              variant="soft"
            >
              <Chip.Label>{alarmLevelCopy[rule.level].label}</Chip.Label>
            </Chip>
          </View>
          <Typography color="muted" type="body-sm">
            {alarmRuleSentence(rule)}
          </Typography>
        </View>
      </Pressable>
      <View className="px-4">
        <Switch
          accessibilityLabel={alarmsCopy.a11yRuleSwitch(rule.symbol)}
          isSelected={isEnabled}
          onSelectedChange={setIsEnabled}
        />
      </View>
    </View>
  )
}
