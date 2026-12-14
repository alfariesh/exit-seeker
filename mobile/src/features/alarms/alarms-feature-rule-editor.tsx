import { router } from 'expo-router'
import { Alert } from 'heroui-native/alert'
import { Button } from 'heroui-native/button'
import { Select } from 'heroui-native/select'
import { Skeleton } from 'heroui-native/skeleton'
import { Slider } from 'heroui-native/slider'
import { Spinner } from 'heroui-native/spinner'
import { Switch } from 'heroui-native/switch'
import { Tabs } from 'heroui-native/tabs'
import { Typography } from 'heroui-native/text'
import { useToast } from 'heroui-native/toast'
import { useState } from 'react'
import { View } from 'react-native'

import { AlertIcon } from '@/components/alert-icon'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { tabularNums } from '@/components/number-style'
import type { AlarmRule, AlarmRuleType } from '@/lib/api/contract'
import { alarmLevelSchema } from '@/lib/api/contract'
import { commonCopy } from '@/lib/copy'
import { formatChartTime } from '@/lib/format'
import { useIsOnline } from '@/lib/query-network'
import { useNow } from '@/lib/use-now'
import { haptics } from '@/lib/haptics'
import { alarmLevelCopy, alarmRuleSentence, alarmRuleTypeCopy, alarmsCopy, alarmWindowLabel } from './alarms-copy'
import { alarmRuleErrorMessage, useAlarmRuleActions, useAlarmRulesView } from './data-access/use-alarms'
import type { RuleDraft } from './util/rule-settings'
import {
  alarmWindows,
  draftChanged,
  draftFor,
  ruleSettings,
  ruleTypes,
  slotsFull,
  snoozedUntil,
} from './util/rule-settings'

const levelOptions = alarmLevelSchema.options.map((level) => ({ value: level, label: alarmLevelCopy[level].label }))

function isRuleType(value: string): value is AlarmRuleType {
  return (ruleTypes as readonly string[]).includes(value)
}

type RuleEditorProps = {
  mint: string
  symbol: string
  /** Whether the wallet holds the token now; a token it does not hold has nothing for a new alarm to protect. */
  isHeld: boolean
}

/**
 * The alarm rules of one token on the token screen (DESIGN.md §6.4, PRODUCT.md §6.5), owner mode only: one form per
 * rule type, armed, changed, switched off and removed on the server.
 */
export function AlarmsFeatureRuleEditor({ mint, symbol, isHeld }: RuleEditorProps) {
  const view = useAlarmRulesView()
  const tokenRules = view?.status === 'ready' ? view.data.rules.filter((rule) => rule.mint === mint) : []
  const [chosenType, setChosenType] = useState<AlarmRuleType | null>(null)
  // Open on the first armed rule of the token, else on the liquidity drop (the product default).
  const type = chosenType ?? tokenRules[0]?.type ?? 'liquidity_drop'

  if (!view) return null
  if (view.status === 'loading') {
    return (
      <View className="gap-4 rounded-3xl bg-surface p-4">
        <Skeleton className="h-10 w-full rounded-xl" />
        <Skeleton className="h-5 w-48 rounded-md" />
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-8 w-full rounded-md" />
      </View>
    )
  }
  if (view.status === 'error') {
    return (
      <View className="gap-3 rounded-3xl bg-surface p-4">
        <Typography weight="semibold">{alarmsCopy.editorLoadFailed}</Typography>
        <Typography color="muted" type="body-sm">
          {view.message}
        </Typography>
        <Button onPress={view.retry} variant="secondary">
          {commonCopy.retry}
        </Button>
      </View>
    )
  }

  const rule = tokenRules.find((candidate) => candidate.type === type)
  const full = slotsFull(view.data.rules, view.data.slotLimit, mint)

  return (
    <View className="gap-4 rounded-3xl bg-surface p-4">
      <Tabs
        onValueChange={(next) => {
          if (isRuleType(next)) setChosenType(next)
        }}
        value={type}
      >
        <Tabs.List className="w-full">
          <Tabs.Indicator />
          {ruleTypes.map((ruleType) => {
            const armed = tokenRules.some((candidate) => candidate.type === ruleType && candidate.enabled)
            return (
              <Tabs.Trigger className="min-h-11 flex-1 flex-row gap-1.5 px-2" key={ruleType} value={ruleType}>
                {/* Three tabs share a card's width: with a large system font a label shrinks to fit on one line
                    instead of breaking inside a word. */}
                <Tabs.Label adjustsFontSizeToFit className="shrink" minimumFontScale={0.7} numberOfLines={1}>
                  {alarmRuleTypeCopy[ruleType].label}
                </Tabs.Label>
                {/* A dot marks the types that are armed, so a second rule on the token is not hidden. */}
                {armed ? (
                  <View accessibilityLabel={alarmsCopy.editorArmed} className="size-1.5 rounded-full bg-accent" />
                ) : null}
              </Tabs.Trigger>
            )
          })}
        </Tabs.List>
      </Tabs>
      <RuleForm
        isHeld={isHeld}
        isSlotsFull={full}
        key={`${type}:${rule?.id ?? 'new'}`}
        mint={mint}
        rule={rule}
        slotLimit={view.data.slotLimit}
        symbol={symbol}
        type={type}
      />
    </View>
  )
}

type RuleFormProps = {
  mint: string
  symbol: string
  type: AlarmRuleType
  rule: AlarmRule | undefined
  isHeld: boolean
  isSlotsFull: boolean
  slotLimit: number
}

function RuleForm({ mint, symbol, type, rule, isHeld, isSlotsFull, slotLimit }: RuleFormProps) {
  const { toast } = useToast()
  const isOnline = useIsOnline()
  const now = useNow()
  const { create, update, remove } = useAlarmRuleActions()
  const [draft, setDraft] = useState<RuleDraft>(() => draftFor(type, rule))
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false)
  const settings = ruleSettings[type]
  const busy = create.isPending || update.isPending || remove.isPending
  const selectedLevel = levelOptions.find((option) => option.value === draft.level)
  const pausedUntil = rule ? snoozedUntil(rule, now) : null
  // While a switch change is on its way, show where it is going.
  const pendingEnabled = update.isPending ? update.variables.change.enabled : undefined
  const isEnabled = pendingEnabled ?? rule?.enabled ?? false

  function fail(label: string, error: unknown) {
    toast.show({ label, description: alarmRuleErrorMessage(error), variant: 'danger' })
  }

  // Arming and removing change the list, which remounts this form (its key holds the rule's id). Callbacks given
  // to `mutate` are dropped with the old form, so these two wait for the promise instead.
  function arm() {
    create
      .mutateAsync({ mint, type, thresholdPct: draft.thresholdPct, windowMin: draft.windowMin, level: draft.level })
      .then(
        () => toast.show({ label: alarmsCopy.ruleArmed(symbol), variant: 'success' }),
        (error: unknown) => fail(alarmsCopy.ruleSaveFailed, error),
      )
  }

  function save(target: AlarmRule) {
    update.mutate(
      {
        id: target.id,
        change: { thresholdPct: draft.thresholdPct, windowMin: draft.windowMin, level: draft.level },
      },
      {
        onSuccess: () => toast.show({ label: alarmsCopy.ruleSaved, variant: 'success' }),
        onError: (error) => fail(alarmsCopy.ruleSaveFailed, error),
      },
    )
  }

  function toggle(target: AlarmRule, enabled: boolean) {
    update.mutate(
      { id: target.id, change: { enabled } },
      {
        onSuccess: () =>
          toast.show({
            label: enabled ? alarmsCopy.ruleEnabled(symbol) : alarmsCopy.ruleDisabled(symbol),
            variant: 'default',
          }),
        onError: (error) => fail(alarmsCopy.ruleSwitchFailed, error),
      },
    )
  }

  function confirmDelete(target: AlarmRule) {
    remove.mutateAsync(target.id).then(
      () => {
        setIsConfirmingDelete(false)
        toast.show({ label: alarmsCopy.ruleDeleted, variant: 'default' })
      },
      (error: unknown) => {
        setIsConfirmingDelete(false)
        fail(alarmsCopy.ruleDeleteFailed, error)
      },
    )
  }

  return (
    <View className="gap-4">
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-1 gap-0.5">
          <Typography weight="semibold">
            {rule ? (isEnabled ? alarmsCopy.editorArmed : alarmsCopy.offState) : alarmRuleTypeCopy[type].label}
          </Typography>
          <Typography color="muted" type="body-sm">
            {alarmRuleSentence({ type, thresholdPct: draft.thresholdPct, windowMin: draft.windowMin })}
          </Typography>
          {pausedUntil ? (
            <Typography className="text-warning" type="body-xs">
              {alarmsCopy.snoozedUntil(formatChartTime(pausedUntil, '24h'))}
            </Typography>
          ) : null}
        </View>
        {rule ? (
          <Switch
            accessibilityLabel={alarmsCopy.a11yRuleSwitch(symbol)}
            isDisabled={busy || !isOnline}
            isSelected={isEnabled}
            onSelectedChange={(next) => toggle(rule, next)}
          />
        ) : null}
      </View>
      {rule ? null : (
        <Typography color="muted" type="body-xs">
          {alarmRuleTypeCopy[type].description}
        </Typography>
      )}

      <View className="gap-2">
        <Typography color="muted" type="body-xs">
          {alarmsCopy.editorLevel}
        </Typography>
        <Select
          onValueChange={(option) => {
            const next = alarmLevelSchema.safeParse(option?.value)
            if (next.success) setDraft((current) => ({ ...current, level: next.data }))
          }}
          presentation="popover"
          value={selectedLevel}
        >
          <Select.Trigger accessibilityLabel={alarmsCopy.editorLevel}>
            <Select.Value placeholder={alarmsCopy.editorLevel} />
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
        maxValue={settings.max}
        minValue={settings.min}
        onChange={(value) => {
          const next = Array.isArray(value) ? value[0] : value
          if (next !== undefined) setDraft((current) => ({ ...current, thresholdPct: next }))
        }}
        step={settings.step}
        value={draft.thresholdPct}
      >
        <View className="flex-row items-center justify-between">
          <Typography color="muted" type="body-xs">
            {alarmsCopy.editorThreshold}
          </Typography>
          <Typography style={tabularNums} type="body-sm" weight="semibold">
            {alarmsCopy.editorThresholdValue(draft.thresholdPct)}
          </Typography>
        </View>
        <Slider.Track>
          <Slider.Fill />
          <Slider.Thumb />
        </Slider.Track>
      </Slider>

      {settings.hasWindow ? (
        <View className="gap-2">
          <Typography color="muted" type="body-xs">
            {alarmsCopy.editorWindow}
          </Typography>
          <Tabs
            onValueChange={(next) => {
              const windowMin = alarmWindows.find((candidate) => String(candidate) === next)
              if (windowMin !== undefined) setDraft((current) => ({ ...current, windowMin }))
            }}
            value={String(draft.windowMin)}
          >
            <Tabs.List className="w-full">
              <Tabs.Indicator />
              {alarmWindows.map((windowMin) => (
                <Tabs.Trigger className="min-h-11 flex-1" key={windowMin} value={String(windowMin)}>
                  <Tabs.Label>{alarmWindowLabel(windowMin)}</Tabs.Label>
                </Tabs.Trigger>
              ))}
            </Tabs.List>
          </Tabs>
        </View>
      ) : null}

      {isOnline ? null : (
        <Typography color="muted" type="body-xs">
          {alarmsCopy.editorOffline}
        </Typography>
      )}

      {rule ? (
        <View className="gap-2">
          <Button
            accessibilityLabel={alarmsCopy.editorSave}
            isDisabled={busy || !isOnline || !draftChanged(type, rule, draft)}
            onPress={() => save(rule)}
            variant="secondary"
          >
            {update.isPending && pendingEnabled === undefined ? <Spinner size="sm" /> : alarmsCopy.editorSave}
          </Button>
          <Button isDisabled={busy || !isOnline} onPress={() => setIsConfirmingDelete(true)} variant="danger-soft">
            {alarmsCopy.editorDelete}
          </Button>
          <ConfirmDialog
            confirmLabel={alarmsCopy.editorDeleteConfirm}
            description={alarmsCopy.editorDeleteDescription}
            isConfirming={remove.isPending}
            isOpen={isConfirmingDelete}
            onConfirm={() => confirmDelete(rule)}
            onOpenChange={setIsConfirmingDelete}
            title={alarmsCopy.editorDeleteTitle(symbol)}
            tone="danger"
          />
        </View>
      ) : !isHeld ? (
        <Typography color="muted" type="body-sm">
          {alarmsCopy.editorNotHeld}
        </Typography>
      ) : isSlotsFull ? (
        <View className="gap-3">
          <Alert status="warning">
            <Alert.Indicator>
              <AlertIcon status="warning" />
            </Alert.Indicator>
            <Alert.Content>
              <Alert.Title>{alarmsCopy.editorSlotsFullTitle}</Alert.Title>
              <Alert.Description>{alarmsCopy.editorSlotsFull(slotLimit)}</Alert.Description>
            </Alert.Content>
          </Alert>
          <Button onPress={() => router.navigate('/alarms')} variant="secondary">
            {alarmsCopy.editorOpenAlarms}
          </Button>
        </View>
      ) : (
        <Button
          accessibilityLabel={alarmsCopy.editorArm}
          isDisabled={busy || !isOnline}
          onPress={() => {
            haptics.primary()
            arm()
          }}
          variant="primary"
        >
          {create.isPending ? <Spinner size="sm" /> : alarmsCopy.editorArm}
        </Button>
      )}
    </View>
  )
}
