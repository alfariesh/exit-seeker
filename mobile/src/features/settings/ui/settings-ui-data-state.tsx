import { router } from 'expo-router'
import { Button } from 'heroui-native/button'
import { Typography } from 'heroui-native/text'
import { View } from 'react-native'

import { SettingRow } from '@/components/setting-row'
import { $devDataState, DEV_DATA_STATES, useDevDataState } from '@/lib/dev-data-state'
import { $devExitRehearsal, useDevExitRehearsal } from '@/lib/dev-exit-rehearsal'
import { FIXTURE_EXAMPLE_MINT } from '@/lib/fixtures/portfolio'
import { dataStateCopy, settingsCopy } from '../settings-copy'

/** Development switch: puts Portfolio and Token into each of their four states (ROADMAP 1.3). */
export function SettingsUiDataState() {
  const current = useDevDataState()

  return (
    <View className="gap-3 rounded-3xl bg-surface p-4">
      <View className="gap-0.5">
        <Typography weight="semibold">{settingsCopy.dataState}</Typography>
        <Typography color="muted" type="body-xs">
          {settingsCopy.dataStateDescription}
        </Typography>
      </View>
      <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
        {DEV_DATA_STATES.map((state) => (
          <Button
            accessibilityRole="radio"
            accessibilityState={{ selected: state === current }}
            key={state}
            onPress={() => $devDataState.set(state)}
            size="sm"
            variant={state === current ? 'primary' : 'tertiary'}
          >
            {dataStateCopy[state]}
          </Button>
        ))}
      </View>
      {/* A loading or failed Portfolio has no rows to tap, so the Token screen needs its own way in. */}
      <Button
        onPress={() => router.push({ pathname: '/token/[mint]', params: { mint: FIXTURE_EXAMPLE_MINT } })}
        size="sm"
        variant="secondary"
      >
        {settingsCopy.dataStateOpenToken}
      </Button>
    </View>
  )
}

/**
 * Development switch for the Exit screen (ROADMAP 3.4): a rehearsal quote lets the wallet, expiry and failure paths
 * be checked with an empty wallet. The button opens Exit directly, because an empty wallet has no row to start from.
 */
export function SettingsUiExitRehearsal() {
  const isOn = useDevExitRehearsal()
  return (
    <View className="gap-3 rounded-3xl bg-surface p-4">
      <SettingRow
        description={settingsCopy.exitRehearsalDescription}
        icon="swapVertical"
        title={settingsCopy.exitRehearsal}
        trailing={{ kind: 'switch', isSelected: isOn, onSelectedChange: (next) => $devExitRehearsal.set(next) }}
      />
      <Button
        onPress={() => router.push({ pathname: '/exit/[mint]', params: { mint: FIXTURE_EXAMPLE_MINT } })}
        size="sm"
        variant="secondary"
      >
        {settingsCopy.exitRehearsalOpen}
      </Button>
    </View>
  )
}
