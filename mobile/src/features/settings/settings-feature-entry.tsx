import Constants from 'expo-constants'
import Ionicons from '@expo/vector-icons/Ionicons'
import { Link } from 'expo-router'
import { Card } from 'heroui-native/card'
import { PressableFeedback } from 'heroui-native/pressable-feedback'
import { Text, View } from 'react-native'

import { devCopy } from '@/features/dev'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import packageJson from '../../../package.json'

export function SettingsFeatureEntry() {
  const { tintColor } = useTheme()
  const appName = Constants.expoConfig?.name ?? 'Mobile'
  const appVersion = packageJson.version

  return (
    <ShellUiPage contentClassName="flex-1 justify-between gap-0">
      <View className="gap-6">
        <Link asChild href="/settings/cluster">
          <PressableFeedback accessibilityRole="button">
            <Card className="gap-2 overflow-hidden p-5">
              <PressableFeedback.Ripple animation={{ backgroundColor: { value: tintColor } }} />
              <View className="flex-row items-center gap-2">
                <Ionicons color={tintColor} name="server-outline" size={22} />
                <Card.Title className="flex-1 text-xl font-bold">Cluster</Card.Title>
                <Ionicons color={tintColor} name="chevron-forward" size={18} />
              </View>
              <Card.Description className="leading-relaxed">RPC and wallet authorization target.</Card.Description>
            </Card>
          </PressableFeedback>
        </Link>
        {__DEV__ ? (
          <Link asChild href="/dev/diagnostics">
            <PressableFeedback accessibilityRole="button">
              <Card className="gap-2 overflow-hidden p-5">
                <PressableFeedback.Ripple animation={{ backgroundColor: { value: tintColor } }} />
                <View className="flex-row items-center gap-2">
                  <Ionicons color={tintColor} name="pulse-outline" size={22} />
                  <Card.Title className="flex-1 text-xl font-bold">{devCopy.entryTitle}</Card.Title>
                  <Ionicons color={tintColor} name="chevron-forward" size={18} />
                </View>
                <Card.Description className="leading-relaxed">{devCopy.entryDescription}</Card.Description>
              </Card>
            </PressableFeedback>
          </Link>
        ) : null}
        {__DEV__ ? (
          <Link asChild href="/dev/gallery">
            <PressableFeedback accessibilityRole="button">
              <Card className="gap-2 overflow-hidden p-5">
                <PressableFeedback.Ripple animation={{ backgroundColor: { value: tintColor } }} />
                <View className="flex-row items-center gap-2">
                  <Ionicons color={tintColor} name="color-palette-outline" size={22} />
                  <Card.Title className="flex-1 text-xl font-bold">{devCopy.galleryTitle}</Card.Title>
                  <Ionicons color={tintColor} name="chevron-forward" size={18} />
                </View>
                <Card.Description className="leading-relaxed">{devCopy.galleryEntryDescription}</Card.Description>
              </Card>
            </PressableFeedback>
          </Link>
        ) : null}
      </View>
      <Text className="w-full py-3 text-center text-muted">{`${appName} v${appVersion}`}</Text>
    </ShellUiPage>
  )
}
