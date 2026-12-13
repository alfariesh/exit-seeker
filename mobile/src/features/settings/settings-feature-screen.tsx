import { useStore } from '@nanostores/react'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { router } from 'expo-router'
import { Linking, ScrollView } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { CoinGeckoAttribution } from '@/components/coingecko-attribution'
import { ListDivider } from '@/components/list-divider'
import { ScreenTitle } from '@/components/screen-header'
import { SettingRow } from '@/components/setting-row'
import { useTabBarSpace } from '@/features/shell'
import { appBuild, appVersion } from '@/lib/app-info'
import { attributionCopy } from '@/lib/copy'
import { FIXTURE_SAMPLE_WALLET } from '@/lib/fixtures/portfolio'
import { UNKNOWN } from '@/lib/format'
import { enterUp } from '@/lib/motion'
import { shortAddress } from '@/lib/solana-address'
import type { ViewMode } from '@/lib/view-mode'
import { setViewMode, useViewMode } from '@/lib/view-mode'
import { $alarmSound, $alarmVoice, $hideDust } from './data-access/preferences'
import { settingsCopy } from './settings-copy'
import { SettingsUiDataState } from './ui/settings-ui-data-state'
import { SettingsUiSection } from './ui/settings-ui-section'

const modeLabel: Record<ViewMode['kind'], string> = {
  owner: settingsCopy.walletOwner,
  watch: settingsCopy.walletWatch,
  sample: settingsCopy.walletSample,
}

const leaveLabel: Record<ViewMode['kind'], string> = {
  owner: settingsCopy.walletLeaveOwner,
  watch: settingsCopy.walletLeaveWatch,
  sample: settingsCopy.walletLeaveSample,
}

export function SettingsFeatureScreen() {
  const insets = useSafeAreaInsets()
  const tabBarSpace = useTabBarSpace()
  const mode = useViewMode()
  const { account, disconnect } = useMobileWallet()
  const hideDust = useStore($hideDust)
  const alarmSound = useStore($alarmSound)
  const alarmVoice = useStore($alarmVoice)

  async function leave() {
    // A wallet that connected stays authorised until it is told otherwise; a sample or pasted address has none.
    if (account) await disconnect().catch(() => undefined)
    setViewMode(null)
  }

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="gap-6 px-4"
      contentContainerStyle={{ paddingBottom: tabBarSpace + 16, paddingTop: insets.top + 8 }}
      showsVerticalScrollIndicator={false}
    >
      <ScreenTitle title={settingsCopy.title} />

      {mode ? (
        <Animated.View entering={enterUp(0)}>
          <SettingsUiSection title={settingsCopy.wallet}>
            <SettingRow
              description={modeLabel[mode.kind]}
              icon={mode.kind === 'owner' ? 'wallet' : 'view'}
              title={mode.kind === 'sample' ? mode.label : shortAddress(mode.address, 6)}
              trailing={{ kind: 'value', text: mode.kind === 'sample' ? shortAddress(mode.address) : '' }}
            />
            <ListDivider inset="icon" />
            <SettingRow
              description={
                mode.kind === 'owner' ? settingsCopy.walletLeaveOwnerDescription : settingsCopy.walletLeaveDescription
              }
              icon="logout"
              onPress={() => void leave()}
              title={leaveLabel[mode.kind]}
            />
          </SettingsUiSection>
        </Animated.View>
      ) : null}

      <Animated.View entering={enterUp(1)}>
        <SettingsUiSection note={settingsCopy.seekerNote} title={settingsCopy.seeker}>
          <SettingRow icon="phone" title={settingsCopy.seekerToken} trailing={{ kind: 'value', text: UNKNOWN }} />
          <ListDivider inset="icon" />
          <SettingRow icon="link" title={settingsCopy.seekerName} trailing={{ kind: 'value', text: UNKNOWN }} />
        </SettingsUiSection>
      </Animated.View>

      <Animated.View entering={enterUp(2)}>
        <SettingsUiSection note={settingsCopy.deliveryNote} title={settingsCopy.delivery}>
          <SettingRow
            icon="bell"
            title={settingsCopy.deliveryNotifications}
            trailing={{ kind: 'value', text: UNKNOWN }}
          />
          <ListDivider inset="icon" />
          <SettingRow icon="battery" title={settingsCopy.deliveryBattery} trailing={{ kind: 'value', text: UNKNOWN }} />
          <ListDivider inset="icon" />
          <SettingRow
            icon="megaphone"
            title={settingsCopy.deliveryFullScreen}
            trailing={{ kind: 'value', text: UNKNOWN }}
          />
        </SettingsUiSection>
      </Animated.View>

      <Animated.View entering={enterUp(3)}>
        <SettingsUiSection note={settingsCopy.soundNote} title={settingsCopy.sound}>
          <SettingRow
            description={settingsCopy.soundAlarmDescription}
            icon="volume"
            title={settingsCopy.soundAlarm}
            trailing={{ kind: 'switch', isSelected: alarmSound, onSelectedChange: (value) => $alarmSound.set(value) }}
          />
          <ListDivider inset="icon" />
          <SettingRow
            description={settingsCopy.soundVoiceDescription}
            icon="megaphone"
            title={settingsCopy.soundVoice}
            trailing={{ kind: 'switch', isSelected: alarmVoice, onSelectedChange: (value) => $alarmVoice.set(value) }}
          />
        </SettingsUiSection>
      </Animated.View>

      <Animated.View entering={enterUp(4)}>
        <SettingsUiSection note={settingsCopy.displayNote} title={settingsCopy.display}>
          <SettingRow
            description={settingsCopy.hideDustDescription}
            icon="viewOff"
            title={settingsCopy.hideDust}
            trailing={{ kind: 'switch', isSelected: hideDust, onSelectedChange: (value) => $hideDust.set(value) }}
          />
        </SettingsUiSection>
      </Animated.View>

      <Animated.View entering={enterUp(5)}>
        <SettingsUiSection title={settingsCopy.samples}>
          <SettingRow
            description={settingsCopy.samplesDescription}
            icon="sampleWallets"
            onPress={() => {
              setViewMode({ kind: 'sample', ...FIXTURE_SAMPLE_WALLET })
              router.navigate('/')
            }}
            title={FIXTURE_SAMPLE_WALLET.label}
          />
        </SettingsUiSection>
      </Animated.View>

      <Animated.View entering={enterUp(6)}>
        <SettingsUiSection title={settingsCopy.about}>
          <SettingRow
            description={attributionCopy.label}
            icon="chart"
            onPress={() => {
              Linking.openURL(attributionCopy.url).catch(() => undefined)
            }}
            title={settingsCopy.aboutData}
          />
          <ListDivider inset="icon" />
          <SettingRow
            icon="info"
            title={settingsCopy.aboutVersion}
            trailing={{ kind: 'value', text: appVersion ? `${appVersion} (${appBuild ?? UNKNOWN})` : UNKNOWN }}
          />
          <ListDivider inset="icon" />
          <SettingRow
            icon="code"
            isDisabled
            title={settingsCopy.aboutLicences}
            trailing={{ kind: 'value', text: settingsCopy.aboutLater }}
          />
          <ListDivider inset="icon" />
          <SettingRow
            icon="shield"
            isDisabled
            title={settingsCopy.aboutPrivacy}
            trailing={{ kind: 'value', text: settingsCopy.aboutLater }}
          />
        </SettingsUiSection>
      </Animated.View>

      {__DEV__ ? (
        <Animated.View className="gap-3" entering={enterUp(7)}>
          <SettingsUiSection note={settingsCopy.developerNote} title={settingsCopy.developer}>
            <SettingRow icon="palette" onPress={() => router.push('/dev/gallery')} title={settingsCopy.devGallery} />
            <ListDivider inset="icon" />
            <SettingRow
              icon="activity"
              onPress={() => router.push('/dev/diagnostics')}
              title={settingsCopy.devDiagnostics}
            />
            <ListDivider inset="icon" />
            <SettingRow
              icon="tools"
              onPress={() => router.push('/dev/wallet-actions')}
              title={settingsCopy.devWalletTools}
            />
            <ListDivider inset="icon" />
            <SettingRow icon="server" onPress={() => router.push('/dev/cluster')} title={settingsCopy.devCluster} />
          </SettingsUiSection>
          <SettingsUiDataState />
        </Animated.View>
      ) : null}

      <CoinGeckoAttribution />
    </ScrollView>
  )
}
