import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { Redirect } from 'expo-router'
import { Button } from 'heroui-native/button'
import { useThemeColor } from 'heroui-native/hooks'
import { Spinner } from 'heroui-native/spinner'
import { Typography } from 'heroui-native/text'
import { useToast } from 'heroui-native/toast'
import { ScrollView, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Icon } from '@/components/icon/icon'
import { BackHeader } from '@/components/screen-header'
import { enterUp } from '@/lib/motion'
import { shortAddress } from '@/lib/solana-address'
import { setViewMode } from '@/lib/view-mode'
import { haptics } from '@/lib/haptics'
import { authCopy } from './auth-copy'
import { useSignIn } from './data-access/use-sign-in'
import type { SignInFailure } from './util/sign-in-request'
import { signInFailure } from './util/sign-in-request'

const SIGN_IN_TOAST_ID = 'wallet-sign-in'

const failureToast: Record<SignInFailure, { label: string; description: string; variant: 'warning' | 'danger' }> = {
  cancelled: {
    label: authCopy.signInCancelledTitle,
    description: authCopy.signInCancelledDescription,
    variant: 'warning',
  },
  declined: {
    label: authCopy.signInDeclinedTitle,
    description: authCopy.signInDeclinedDescription,
    variant: 'warning',
  },
  timeout: { label: authCopy.timeoutTitle, description: authCopy.timeoutDescription, variant: 'warning' },
  no_wallet: { label: authCopy.noWalletTitle, description: authCopy.noWalletDescription, variant: 'danger' },
  expired: { label: authCopy.signInExpiredTitle, description: authCopy.signInExpiredDescription, variant: 'warning' },
  rejected: { label: authCopy.signInRejectedTitle, description: authCopy.signInRejectedDescription, variant: 'danger' },
  network: { label: authCopy.signInNetworkTitle, description: authCopy.signInNetworkDescription, variant: 'danger' },
  other: { label: authCopy.signInFailedTitle, description: authCopy.signInFailedDescription, variant: 'danger' },
}

/**
 * After a wallet connects: sign in (owner mode) or skip (watch the connected address). A failed sign-in stays on
 * this screen with a message, so the user can try again or skip without connecting a second time.
 */
export function AuthFeatureSignIn() {
  const insets = useSafeAreaInsets()
  const { account } = useMobileWallet()
  const { toast } = useToast()
  const signIn = useSignIn()
  const [muted, success] = useThemeColor(['muted', 'success'])

  // Opened without a connected wallet (a stale deep link): there is nothing to sign in with.
  if (!account) return <Redirect href="/welcome" />
  const address = String(account.address)
  const isSigning = signIn.isPending

  function startSignIn() {
    toast.hide(SIGN_IN_TOAST_ID)
    signIn.mutate(undefined, {
      onError: (error) => toast.show({ ...failureToast[signInFailure(error)], id: SIGN_IN_TOAST_ID }),
    })
  }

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
              <Typography numberOfLines={1} weight="semibold">
                {account.label ?? shortAddress(address)}
              </Typography>
            </View>
            {/* Without a wallet name the address is already the title: it is not repeated. */}
            {account.label ? (
              <Typography className="shrink-0" color="muted" numberOfLines={1} type="body-sm">
                {shortAddress(address)}
              </Typography>
            ) : null}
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
            {authCopy.signInWalletNote}
          </Typography>
          <Button
            isDisabled={isSigning}
            onPress={() => {
              haptics.primary()
              startSignIn()
            }}
            size="lg"
          >
            {isSigning ? <Spinner color="default" size="sm" /> : null}
            <Button.Label>{isSigning ? authCopy.signingIn : authCopy.signInButton}</Button.Label>
          </Button>
          <Button
            isDisabled={isSigning}
            onPress={() => setViewMode({ kind: 'watch', address })}
            size="lg"
            variant="ghost"
          >
            {authCopy.signInSkip}
          </Button>
        </Animated.View>
      </ScrollView>
    </View>
  )
}
