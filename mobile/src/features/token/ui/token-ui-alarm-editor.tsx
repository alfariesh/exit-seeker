import { Button } from 'heroui-native/button'
import { Select } from 'heroui-native/select'
import { Slider } from 'heroui-native/slider'
import { Switch } from 'heroui-native/switch'
import { Typography } from 'heroui-native/text'
import { useToast } from 'heroui-native/toast'
import { useState } from 'react'
import { View } from 'react-native'

import { tabularNums } from '@/components/number-style'
import { alarmLevelCopy, alarmRuleSentence, useAlarmRule } from '@/features/alarms'
import type { AlarmLevel } from '@/lib/api/contract'
import { alarmLevelSchema } from '@/lib/api/contract'
import { tokenCopy } from '../token-copy'

const THRESHOLD = { min: 10, max: 60, step: 5, fallback: 30 }
const DEFAULT_WINDOW_MIN = 15

const levelOptions = alarmLevelSchema.options.map((level) => ({ value: level, label: alarmLevelCopy[level].label }))

/**
 * The alarm rule of one token (owner mode only). Phase 1.3 edits it on screen only: saving reaches the server
 * in Phase 4.2, and the screen says so instead of pretending.
 */
export function TokenUiAlarmEditor({ mint }: { mint: string }) {
  const rule = useAlarmRule(mint)
  const { toast } = useToast()
  const [isArmed, setIsArmed] = useState(rule?.enabled ?? false)
  const [level, setLevel] = useState<AlarmLevel>(rule?.level ?? 'alarm')
  const [threshold, setThreshold] = useState(rule?.thresholdPct ?? THRESHOLD.fallback)
  const type = rule?.type ?? 'liquidity_drop'
  const selected = levelOptions.find((option) => option.value === level)

  return (
    <View className="gap-4 rounded-3xl bg-surface p-4">
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-1 gap-0.5">
          <Typography weight="semibold">{tokenCopy.alarmArmed}</Typography>
          <Typography color="muted" type="body-sm">
            {alarmRuleSentence({ type, thresholdPct: threshold, windowMin: rule?.windowMin ?? DEFAULT_WINDOW_MIN })}
          </Typography>
        </View>
        <Switch accessibilityLabel={tokenCopy.alarmArmed} isSelected={isArmed} onSelectedChange={setIsArmed} />
      </View>
      <View className="gap-2">
        <Typography color="muted" type="body-xs">
          {tokenCopy.alarmLevel}
        </Typography>
        <Select
          onValueChange={(option) => {
            const next = alarmLevelSchema.safeParse(option?.value)
            if (next.success) setLevel(next.data)
          }}
          presentation="popover"
          value={selected}
        >
          <Select.Trigger accessibilityLabel={tokenCopy.alarmLevel}>
            <Select.Value placeholder={tokenCopy.alarmLevel} />
            <Select.TriggerIndicator />
          </Select.Trigger>
          <Select.Portal>
            <Select.Overlay />
            <Select.Content presentation="popover" width="trigger">
              {levelOptions.map((option) => (
                <Select.Item key={option.value} label={option.label} value={option.value}>
                  <View className="flex-1">
                    <Select.ItemLabel />
                    <Select.ItemDescription>{alarmLevelCopy[option.value].description}</Select.ItemDescription>
                  </View>
                  <Select.ItemIndicator />
                </Select.Item>
              ))}
            </Select.Content>
          </Select.Portal>
        </Select>
      </View>
      <Slider
        maxValue={THRESHOLD.max}
        minValue={THRESHOLD.min}
        onChange={(value) => setThreshold(Array.isArray(value) ? (value[0] ?? THRESHOLD.fallback) : value)}
        step={THRESHOLD.step}
        value={threshold}
      >
        <View className="flex-row items-center justify-between">
          <Typography color="muted" type="body-xs">
            {tokenCopy.alarmThreshold}
          </Typography>
          <Typography style={tabularNums} type="body-sm" weight="semibold">
            {tokenCopy.alarmThresholdValue(threshold)}
          </Typography>
        </View>
        <Slider.Track>
          <Slider.Fill />
          <Slider.Thumb />
        </Slider.Track>
      </Slider>
      <Button
        onPress={() =>
          toast.show({
            description: tokenCopy.alarmNotSavedDescription,
            label: tokenCopy.alarmNotSavedTitle,
            variant: 'default',
          })
        }
        variant="secondary"
      >
        {tokenCopy.alarmSave}
      </Button>
    </View>
  )
}
