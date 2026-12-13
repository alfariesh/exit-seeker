import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { Redirect } from 'expo-router'
import { Button } from 'heroui-native/button'
import { useThemeColor } from 'heroui-native/hooks'
import { Typography } from 'heroui-native/text'
import { ScrollView, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Icon } from '@/components/icon/icon'
import { BackHeader } from '@/components/screen-header'
import { enterUp } from '@/lib/motion'
import { shortAddress } from '@/lib/solana-address'
import { setViewMode } from '@/lib/view-mode'
import { authCopy } from './auth-copy'

/** After a wallet connects: sign in (owner mode) or skip (watch the connected address). */
export function AuthFeatureSignIn() {
  const insets = useSafeAreaInsets()
  const { account } = useMobileWallet()
  const [muted, success] = useThemeColor(['muted', 'success'])

  // Opened without a connected wallet (a stale deep link): there is nothing to sign in with.
  if (!account) return <Redirect href="/welcome" />
  const address = String(account.address)

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <BackHeader />
      <ScrollView
        contentContainerClassName="grow justify-between gap-8 px-5 pt-2"
        contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
      >
        <View className="gap-6">
          <Animated.View className="gap-3" entering={enterUp(0)}>
            <Typography accessibilityRole="header" className="text-4xl leading-tight" weight="bold">
              {authCopy.signInTitle}
            </Typography>
            <Typography color="muted">{authCopy.signInBody}</Typography>
          </Animated.View>
          <Animated.View className="flex-row items-center gap-3 rounded-3xl bg-surface p-4" entering={enterUp(1)}>
            <Icon color={muted} name="wallet" size={22} />
            <View className="flex-1">
              <Typography color="muted" type="body-xs">
                {authCopy.signInConnected}
              </Typography>
              <Typography weight="semibold">{account.label ?? shortAddress(address)}</Typography>
            </View>
            <Typography color="muted" type="body-sm">
              {shortAddress(address)}
            </Typography>
          </Animated.View>
          <Animated.View className="gap-3" entering={enterUp(2)}>
            {authCopy.signInPoints.map((point) => (
              <View className="flex-row items-start gap-3" key={point}>
                <View className="pt-0.5">
                  <Icon color={success} name="check" size={18} />
                </View>
                <Typography className="flex-1" type="body-sm">
                  {point}
                </Typography>
              </View>
            ))}
          </Animated.View>
        </View>
        <Animated.View className="gap-3" entering={enterUp(3)}>
          <Typography align="center" color="muted" type="body-xs">
            {authCopy.signInBuildNote}
          </Typography>
          <Button onPress={() => setViewMode({ kind: 'owner', address })} size="lg">
            {authCopy.signInButton}
          </Button>
          <Button onPress={() => setViewMode({ kind: 'watch', address })} size="lg" variant="ghost">
            {authCopy.signInSkip}
          </Button>
        </Animated.View>
      </ScrollView>
    </View>
  )
}
