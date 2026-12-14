import { useStore } from '@nanostores/react'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { router } from 'expo-router'
import { Typography } from 'heroui-native/text'
import { Linking, View } from 'react-native'
import Animated from 'react-native-reanimated'

import { CoinGeckoAttribution } from '@/components/coingecko-attribution'
import { ListDivider } from '@/components/list-divider'
import { ScreenTitle, SectionLabel, TabScreen } from '@/components/screen-header'
import { SettingRow } from '@/components/setting-row'
import { AlarmsUiDeliveryRows } from '@/features/alarms'
import { signOut } from '@/features/auth'
import { resetTips } from '@/features/coach'
import { enterSampleWallet, SamplesUiList } from '@/features/samples'
import { useStatusBarSpace, useTabBarSpace } from '@/features/shell'
import { appBuild, appVersion } from '@/lib/app-info'
import { attributionCopy } from '@/lib/copy'
import { UNKNOWN } from '@/lib/format'
import { enterUp } from '@/lib/motion'
import { useScrollY } from '@/lib/use-scroll-y'
import { shortAddress } from '@/lib/solana-address'
import type { ViewMode } from '@/lib/view-mode'
import { useViewMode } from '@/lib/view-mode'
import { $alarmSound, $alarmVoice, $hideDust } from './data-access/preferences'
import { licences } from './licences.generated'
import { settingsCopy } from './settings-copy'
import { SettingsUiDataState, SettingsUiExitRehearsal } from './ui/settings-ui-data-state'
import { SettingsUiSection } from './ui/settings-ui-section'
import { SettingsUiSeeker } from './ui/settings-ui-seeker'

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
  const tabBarSpace = useTabBarSpace()
  const statusBarSpace = useStatusBarSpace()
  const { scrollY, onScroll } = useScrollY()
  const mode = useViewMode()
  const { account, disconnect } = useMobileWallet()
  const hideDust = useStore($hideDust)
  const alarmSound = useStore($alarmSound)
  const alarmVoice = useStore($alarmVoice)

  function leave() {
    // A wallet that connected stays authorised until it is told otherwise; a sample or pasted address has none.
    void signOut(account ? disconnect : undefined)
  }

  return (
    <TabScreen scrollY={scrollY} title={settingsCopy.title}>
      <Animated.ScrollView
        contentContainerClassName="gap-6 px-4"
        contentContainerStyle={{ paddingBottom: tabBarSpace + 16, paddingTop: statusBarSpace }}
        onScroll={onScroll}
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
                trailing={
                  mode.kind === 'sample' ? { kind: 'value', text: shortAddress(mode.address) } : { kind: 'none' }
                }
              />
              <ListDivider inset="icon" />
              <SettingRow
                description={
                  mode.kind === 'owner' ? settingsCopy.walletLeaveOwnerDescription : settingsCopy.walletLeaveDescription
                }
                icon="logout"
                onPress={leave}
                title={leaveLabel[mode.kind]}
              />
            </SettingsUiSection>
          </Animated.View>
        ) : null}

        <Animated.View entering={enterUp(1)}>
          <SettingsUiSeeker />
        </Animated.View>

        <Animated.View entering={enterUp(2)}>
          <SettingsUiSection note={settingsCopy.deliveryNote} title={settingsCopy.delivery}>
            <AlarmsUiDeliveryRows />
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
          <View className="gap-1">
            <SectionLabel title={settingsCopy.samples} />
            <SamplesUiList
              onPick={(wallet) => {
                enterSampleWallet(wallet)
                router.navigate('/')
              }}
            />
            <Typography className="px-1" color="muted" type="body-xs">
              {settingsCopy.samplesDescription}
            </Typography>
          </View>
        </Animated.View>

        <Animated.View entering={enterUp(6)}>
          <SettingsUiSection title={settingsCopy.about}>
            <SettingRow
              description={settingsCopy.aboutIntroDescription}
              icon="sparkles"
              onPress={() => router.push('/intro')}
              title={settingsCopy.aboutIntro}
            />
            <ListDivider inset="icon" />
            <SettingRow
              description={settingsCopy.aboutTipsDescription}
              icon="refresh"
              onPress={() => {
                resetTips()
                router.navigate('/')
              }}
              title={settingsCopy.aboutTips}
            />
            <ListDivider inset="icon" />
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
              description={settingsCopy.aboutLicencesDescription(licences.length)}
              icon="code"
              onPress={() => router.push('/about/licences')}
              title={settingsCopy.aboutLicences}
            />
            <ListDivider inset="icon" />
            <SettingRow
              description={settingsCopy.aboutPrivacyDescription}
              icon="shield"
              onPress={() => router.push('/about/privacy')}
              title={settingsCopy.aboutPrivacy}
            />
          </SettingsUiSection>
        </Animated.View>

        {__DEV__ ? (
          <Animated.View className="gap-6" entering={enterUp(7)}>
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
            <SettingsUiExitRehearsal />
          </Animated.View>
        ) : null}

        <CoinGeckoAttribution />
      </Animated.ScrollView>
    </TabScreen>
  )
}
