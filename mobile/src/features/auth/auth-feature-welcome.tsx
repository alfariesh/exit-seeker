import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { router } from 'expo-router'
import type { BottomSheetRef } from 'heroui-native/bottom-sheet'
import { Button } from 'heroui-native/button'
import { Spinner } from 'heroui-native/spinner'
import { Typography } from 'heroui-native/text'
import { useToast } from 'heroui-native/toast'
import { useRef, useState } from 'react'
import { ScrollView, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { CoinGeckoAttribution } from '@/components/coingecko-attribution'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { TwoNumberCard } from '@/components/two-number-card'
import { enterSampleWallet, SamplesUiPickerSheet, useSampleWallets } from '@/features/samples'
import { shellCopy, ShellUiExitMark } from '@/features/shell'
import { hasWalletApp } from '@/features/wallet/util/has-wallet-app'
import { walletConnectFailure } from '@/features/wallet/util/wallet-connect-failure'
import { enterUp } from '@/lib/motion'
import { haptics } from '@/lib/haptics'
import { authCopy } from './auth-copy'
import { AuthUiWatchSheet } from './ui/auth-ui-watch-sheet'

const CONNECT_TOAST_ID = 'wallet-connect'

export function AuthFeatureWelcome() {
  const insets = useSafeAreaInsets()
  const { connect } = useMobileWallet()
  const { toast } = useToast()
  const watchSheet = useRef<BottomSheetRef>(null)
  const sampleSheet = useRef<BottomSheetRef>(null)
  // Ask for the list as soon as Welcome shows: the backend then warms the sample portfolios before a tap.
  useSampleWallets()
  const [isConnecting, setIsConnecting] = useState(false)
  const [isNoWalletOpen, setIsNoWalletOpen] = useState(false)

  async function connectWallet() {
    toast.hide(CONNECT_TOAST_ID)
    setIsConnecting(true)
    try {
      // Ask Android first, so a phone without a wallet gets the explanation instead of a failed connect.
      if (!(await hasWalletApp())) {
        setIsNoWalletOpen(true)
        return
      }
      await connect()
      router.push('/sign-in')
    } catch (error) {
      const failure = walletConnectFailure(error)
      if (failure === 'no_wallet') {
        setIsNoWalletOpen(true)
      } else {
        const copy = {
          cancelled: { label: authCopy.cancelledTitle, description: authCopy.cancelledDescription },
          declined: { label: authCopy.declinedTitle, description: authCopy.declinedDescription },
          timeout: { label: authCopy.timeoutTitle, description: authCopy.timeoutDescription },
          other: { label: authCopy.failedTitle, description: authCopy.failedDescription },
        }[failure]
        toast.show({ ...copy, id: CONNECT_TOAST_ID, variant: failure === 'other' ? 'danger' : 'warning' })
      }
    } finally {
      setIsConnecting(false)
    }
  }

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        contentContainerClassName="grow justify-between gap-8 px-5"
        contentContainerStyle={{ paddingBottom: insets.bottom + 8, paddingTop: insets.top + 24 }}
      >
        <View className="gap-8">
          <Animated.View className="flex-row items-center gap-3" entering={enterUp(0)}>
            <ShellUiExitMark size={44} />
            <Typography className="text-2xl" weight="bold">
              {shellCopy.appName}
            </Typography>
          </Animated.View>
          <Animated.View entering={enterUp(1)}>
            <Typography accessibilityRole="header" className="text-4xl leading-tight" weight="bold">
              {authCopy.tagline}
            </Typography>
          </Animated.View>
          <Animated.View entering={enterUp(2)}>
            <TwoNumberCard
              exitValueUsd={3010}
              gapPct={27.6}
              gapUsd={1150}
              grade="trapped"
              paperValueUsd={4160}
              size="section"
              trailing={
                <Typography color="muted" type="body-xs">
                  {authCopy.exampleLabel}
                </Typography>
              }
            />
          </Animated.View>
        </View>
        <Animated.View className="gap-3" entering={enterUp(3)}>
          <Button
            isDisabled={isConnecting}
            onPress={() => {
              haptics.primary()
              void connectWallet()
            }}
            size="lg"
          >
            {isConnecting ? <Spinner color="default" size="sm" /> : null}
            <Button.Label>{isConnecting ? authCopy.connecting : authCopy.connect}</Button.Label>
          </Button>
          <Button
            isDisabled={isConnecting}
            onPress={() => sampleSheet.current?.present()}
            size="lg"
            variant="secondary"
          >
            {authCopy.sample}
          </Button>
          <Button isDisabled={isConnecting} onPress={() => watchSheet.current?.present()} size="lg" variant="ghost">
            {authCopy.watch}
          </Button>
          <CoinGeckoAttribution />
        </Animated.View>
      </ScrollView>
      <AuthUiWatchSheet sheetRef={watchSheet} />
      <SamplesUiPickerSheet onPick={enterSampleWallet} sheetRef={sampleSheet} />
      <ConfirmDialog
        cancelLabel={authCopy.noWalletClose}
        confirmLabel={authCopy.sample}
        description={authCopy.noWalletDescription}
        isOpen={isNoWalletOpen}
        onConfirm={() => {
          setIsNoWalletOpen(false)
          sampleSheet.current?.present()
        }}
        onOpenChange={setIsNoWalletOpen}
        title={authCopy.noWalletTitle}
      />
    </View>
  )
}
