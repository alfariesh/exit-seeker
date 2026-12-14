import { Button } from 'heroui-native/button'
import { useThemeColor } from 'heroui-native/hooks'
import { Spinner } from 'heroui-native/spinner'
import { Typography } from 'heroui-native/text'
import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { Linking, View } from 'react-native'

import { Icon } from '@/components/icon/icon'
import { formatTokenAmount } from '@/lib/format'
import { haptics } from '@/lib/haptics'
import { exitCopy, exitProblemCopy } from '../exit-copy'
import type { ExitProblem } from '../util/exit-problem'
import { explorerUrl } from '../util/exit-quote'

function StatusFrame({
  visual,
  title,
  description,
  children,
}: {
  visual: ReactNode
  title: string
  description: string
  children?: ReactNode
}) {
  return (
    <View accessibilityLiveRegion="polite" className="items-center gap-3 px-2 py-10">
      {visual}
      <Typography accessibilityRole="header" align="center" type="h4">
        {title}
      </Typography>
      <Typography align="center" color="muted" type="body-sm">
        {description}
      </Typography>
      {children}
    </View>
  )
}

/** Signing, sending or checking: the sale is out of the user's hands for a moment (DESIGN.md §6.5 step 3). */
export function ExitUiProgress({ step, isOffline }: { step: 'signing' | 'sending' | 'checking'; isOffline: boolean }) {
  const title =
    step === 'signing' ? exitCopy.signingTitle : step === 'sending' ? exitCopy.sendingTitle : exitCopy.checkingTitle
  const description =
    step === 'signing'
      ? exitCopy.signingDescription
      : step === 'sending'
        ? exitCopy.sendingDescription
        : isOffline
          ? exitCopy.checkingOffline
          : exitCopy.checkingDescription
  return <StatusFrame description={description} title={title} visual={<Spinner size="lg" />} />
}

function ExplorerButton({ signature }: { signature: string }) {
  return (
    <Button
      className="self-stretch"
      onPress={() => {
        Linking.openURL(explorerUrl(signature)).catch(() => undefined)
      }}
      variant="secondary"
    >
      <Icon name="externalLink" size={18} />
      <Button.Label>{exitCopy.viewOnExplorer}</Button.Label>
    </Button>
  )
}

/** A confirmed sale: what reached the wallet, and the transaction on the explorer. */
export function ExitUiSuccess({
  receivedAmount,
  expectedAmount,
  output,
  signature,
  onDone,
}: {
  receivedAmount: string | null
  expectedAmount: string
  output: string
  signature: string | null
  onDone: () => void
}) {
  const successColor = useThemeColor('success')
  useEffect(() => {
    haptics.success()
  }, [])
  return (
    <StatusFrame
      description={
        receivedAmount
          ? exitCopy.doneReceived(formatTokenAmount(receivedAmount, output))
          : exitCopy.doneExpected(formatTokenAmount(expectedAmount, output))
      }
      title={exitCopy.doneTitle}
      visual={<Icon color={successColor} name="checkCircle" size={48} />}
    >
      <View className="mt-4 gap-3 self-stretch">
        {signature ? <ExplorerButton signature={signature} /> : null}
        <Button onPress={onDone} size="lg">
          {exitCopy.backToPortfolio}
        </Button>
      </View>
    </StatusFrame>
  )
}

/**
 * Anything that stopped the flow for good: the reason in plain words, and the way on. `onRetry` asks for a fresh
 * quote; it is left out when trying again cannot help (nothing to sell).
 */
export function ExitUiFailure({
  problem,
  signature,
  onRetry,
  onBack,
}: {
  problem: ExitProblem
  signature: string | null
  onRetry?: () => void
  onBack: () => void
}) {
  const [dangerColor, mutedColor] = useThemeColor(['danger', 'muted'])
  const quiet = problem === 'nothing_held' || problem === 'same_asset'
  const copy = exitProblemCopy[problem]
  return (
    <StatusFrame
      description={copy.description}
      title={quiet ? copy.title : exitCopy.failedTitle}
      visual={<Icon color={quiet ? mutedColor : dangerColor} name={quiet ? 'coins' : 'error'} size={48} />}
    >
      {!quiet ? (
        <Typography align="center" type="body-sm" weight="semibold">
          {copy.title}
        </Typography>
      ) : null}
      <View className="mt-4 gap-3 self-stretch">
        {signature ? <ExplorerButton signature={signature} /> : null}
        {onRetry ? (
          <Button onPress={onRetry} size="lg">
            {exitCopy.tryAgain}
          </Button>
        ) : null}
        <Button onPress={onBack} size="lg" variant={onRetry ? 'ghost' : 'secondary'}>
          {exitCopy.back}
        </Button>
      </View>
    </StatusFrame>
  )
}
