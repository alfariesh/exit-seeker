import { router } from 'expo-router'
import { Alert } from 'heroui-native/alert'
import { Button } from 'heroui-native/button'
import { Skeleton } from 'heroui-native/skeleton'
import { Tabs } from 'heroui-native/tabs'
import { Typography } from 'heroui-native/text'
import { useState } from 'react'
import { View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AlertIcon } from '@/components/alert-icon'
import { CoinGeckoAttribution } from '@/components/coingecko-attribution'
import { EmptyState } from '@/components/empty-state'
import { OfflineBanner } from '@/components/offline-banner'
import { GlassTarget, useGlassTarget } from '@/components/glass-bar'
import { Icon } from '@/components/icon/icon'
import { tabularNums } from '@/components/number-style'
import type { SellPercent } from '@/components/percent-picker'
import { PercentPicker } from '@/components/percent-picker'
import { BACK_HEADER_HEIGHT, BackHeader, FloatingHeader, SectionLabel } from '@/components/screen-header'
import { TokenIcon } from '@/components/token-icon'
import { TwoNumberCard } from '@/components/two-number-card'
import { useToken, useTokenPreview } from '@/features/token'
import { percentPickerCopy } from '@/lib/copy'
import { formatPercent, formatTokenAmount } from '@/lib/format'
import { enterUp } from '@/lib/motion'
import { useScrollY } from '@/lib/use-scroll-y'
import { useIsOnline } from '@/lib/query-network'
import { useNow } from '@/lib/use-now'
import { useViewMode } from '@/lib/view-mode'
import { haptics } from '@/lib/haptics'
import { type ExitFlowState, useExitFlow } from './data-access/use-exit-flow'
import { exitCopy, exitProblemCopy } from './exit-copy'
import { canRetryQuote, isFinalQuoteProblem } from './util/exit-problem'
import { isHighImpact, isQuoteFresh, quoteSecondsLeft } from './util/exit-quote'
import { isRehearsalQuote } from './util/rehearsal-quote'
import { ExitUiQuoteCard, ExitUiQuoteSkeleton } from './ui/exit-ui-quote-card'
import { ExitUiFailure, ExitUiProgress, ExitUiSuccess } from './ui/exit-ui-status'

/** The Exit screen (DESIGN.md §6.5). Selling needs owner mode: the seller is always the signed-in wallet. */
export function ExitFeatureScreen({ mint }: { mint: string }) {
  const insets = useSafeAreaInsets()
  const mode = useViewMode()
  if (mode?.kind === 'owner') return <ExitFlow mint={mint} wallet={mode.address} />
  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <BackHeader>
        <Typography accessibilityRole="header" className="flex-1" numberOfLines={1} weight="semibold">
          {exitCopy.titleUnknown}
        </Typography>
      </BackHeader>
      <EmptyState description={exitCopy.readOnlyDescription} icon="lock" title={exitCopy.readOnlyTitle} />
    </View>
  )
}

function leave() {
  if (router.canGoBack()) router.back()
  else router.navigate('/')
}

function ExitFlow({ mint, wallet }: { mint: string; wallet: string }) {
  const insets = useSafeAreaInsets()
  const [glassTarget, setGlassTarget] = useGlassTarget()
  const { scrollY, onScroll } = useScrollY()
  const [headerHeight, setHeaderHeight] = useState(insets.top + BACK_HEADER_HEIGHT)
  const token = useToken(mint, wallet)
  const preview = useTokenPreview(mint, wallet)
  const { state, percent, output, choose, refresh, confirm } = useExitFlow({ mint, wallet })
  const isOnline = useIsOnline()

  const detail = token.status === 'ready' ? token.data : null
  const symbol = detail?.symbol ?? preview?.symbol
  const iconUrl = detail?.iconUrl ?? preview?.iconUrl
  const busy = state.step === 'signing' || state.step === 'sending' || state.step === 'checking'

  return (
    <View className="flex-1 bg-background">
      <GlassTarget ref={setGlassTarget} style={{ flex: 1 }}>
        <Animated.ScrollView
          contentContainerClassName="grow gap-6 px-4"
          contentContainerStyle={{ paddingBottom: insets.bottom + 16, paddingTop: headerHeight + 8 }}
          keyboardShouldPersistTaps="handled"
          onScroll={onScroll}
          showsVerticalScrollIndicator={false}
        >
          {state.step === 'done' ? (
            <ExitUiSuccess
              expectedAmount={state.quoted.quote.outAmount}
              onDone={() => router.navigate('/')}
              output={state.quoted.quote.output}
              receivedAmount={state.receivedAmount}
              signature={state.signature}
            />
          ) : state.step === 'failed' ? (
            <ExitUiFailure
              onBack={leave}
              onRetry={() => refresh()}
              problem={state.problem}
              signature={state.signature}
            />
          ) : state.step === 'quote_failed' && isFinalQuoteProblem(state.problem) ? (
            <ExitUiFailure onBack={leave} problem={state.problem} signature={null} />
          ) : busy ? (
            <ExitUiProgress isOffline={!isOnline} step={state.step} />
          ) : (
            <>
              {/* A quote needs the network: offline, the form says so instead of only failing to quote. */}
              {!isOnline ? <OfflineBanner updatedAt={token.status === 'ready' ? token.updatedAt : null} /> : null}
              <Animated.View className="gap-1" entering={enterUp(0)}>
                <SectionLabel title={percentPickerCopy.label} />
                <PercentPicker onChange={(next) => choose({ percent: next })} value={percent} />
              </Animated.View>
              <Animated.View className="gap-1" entering={enterUp(1)}>
                <SectionLabel title={exitCopy.output} />
                <Tabs onValueChange={(next) => choose({ output: next === 'SOL' ? 'SOL' : 'USDC' })} value={output}>
                  <Tabs.List accessibilityLabel={exitCopy.a11yOutput} className="w-full">
                    <Tabs.Indicator />
                    <Tabs.Trigger className="min-h-12 flex-1" value="USDC">
                      <Tabs.Label>{exitCopy.outputUsdc}</Tabs.Label>
                    </Tabs.Trigger>
                    <Tabs.Trigger className="min-h-12 flex-1" value="SOL">
                      <Tabs.Label>{exitCopy.outputSol}</Tabs.Label>
                    </Tabs.Trigger>
                  </Tabs.List>
                </Tabs>
              </Animated.View>
              {token.status === 'loading' ? (
                <View className="gap-1">
                  <SectionLabel title={exitCopy.position} />
                  <Skeleton className="h-36 rounded-3xl" />
                </View>
              ) : null}
              {detail?.position ? (
                <Animated.View className="gap-1" entering={enterUp(2)}>
                  <SectionLabel title={exitCopy.position} />
                  <TwoNumberCard
                    exitValueUsd={detail.position.exitValueUsd}
                    gapPct={detail.position.gapPct}
                    gapUsd={detail.position.gapUsd}
                    grade={detail.grade ?? 'unpriced'}
                    paperValueUsd={detail.position.paperValueUsd}
                    size="section"
                  />
                  <Typography className="px-1" color="muted" type="body-xs">
                    {exitCopy.positionNote}
                  </Typography>
                </Animated.View>
              ) : null}
              <Animated.View className="gap-1" entering={enterUp(3)}>
                <ExitQuoteSection
                  onRefresh={() => refresh()}
                  onSellQuarter={() => choose({ percent: 25 })}
                  percent={percent}
                  state={state}
                  symbol={symbol ?? ''}
                />
              </Animated.View>
              <View className="mt-auto gap-3">
                <ConfirmButton onConfirm={() => void confirm()} state={state} />
                <CoinGeckoAttribution />
              </View>
            </>
          )}
        </Animated.ScrollView>
      </GlassTarget>
      <FloatingHeader onHeight={setHeaderHeight} scrollY={scrollY} target={glassTarget}>
        <BackHeader>
          {symbol ? <TokenIcon iconUrl={iconUrl} symbol={symbol} /> : null}
          <Typography accessibilityRole="header" className="flex-1" numberOfLines={1} weight="semibold">
            {symbol ? exitCopy.title(symbol) : exitCopy.titleUnknown}
          </Typography>
        </BackHeader>
      </FloatingHeader>
    </View>
  )
}

type FormState = Extract<ExitFlowState, { step: 'quoting' | 'ready' | 'quote_failed' }>

function ExitQuoteSection({
  state,
  symbol,
  percent,
  onRefresh,
  onSellQuarter,
}: {
  state: FormState
  symbol: string
  percent: SellPercent
  onRefresh: () => void
  onSellQuarter: () => void
}) {
  // The countdown ticks once a second while a quote is on screen.
  const now = useNow(1_000)
  const ready = state.step === 'ready' ? state : null
  const secondsLeft = ready ? quoteSecondsLeft(ready.quoted, now) : 0
  const quote = ready?.quoted.quote

  return (
    <>
      <SectionLabel
        title={exitCopy.quote}
        trailing={
          <View className="flex-row items-center gap-1">
            {ready ? (
              <Typography
                className={secondsLeft > 0 ? 'text-muted' : 'text-warning'}
                style={tabularNums}
                type="body-xs"
              >
                {secondsLeft > 0 ? exitCopy.secondsLeft(secondsLeft) : exitCopy.expired}
              </Typography>
            ) : null}
            <Button
              accessibilityLabel={exitCopy.a11yRefresh}
              isDisabled={state.step === 'quoting'}
              isIconOnly
              onPress={onRefresh}
              size="sm"
              variant="ghost"
            >
              <Icon name="refresh" size={18} />
            </Button>
          </View>
        }
      />
      <View className="gap-3">
        {ready?.notice ? (
          <Notice
            description={exitProblemCopy[ready.notice].description}
            status="warning"
            title={exitProblemCopy[ready.notice].title}
          />
        ) : null}
        {ready?.refreshed && quote ? (
          ready.changedFrom ? (
            <Notice
              description={exitCopy.changedDescription(
                formatTokenAmount(ready.changedFrom.outAmount, ready.changedFrom.output),
                formatTokenAmount(quote.outAmount, quote.output),
              )}
              status="accent"
              title={exitCopy.changedTitle}
            />
          ) : (
            <Notice description={exitCopy.unchangedDescription} status="default" title={exitCopy.unchangedTitle} />
          )
        ) : null}
        {quote && isRehearsalQuote(quote) ? (
          <Notice description={exitCopy.rehearsalDescription} status="warning" title={exitCopy.rehearsalTitle} />
        ) : null}
        {quote && isHighImpact(quote) ? (
          <Alert accessibilityLiveRegion="polite" status="danger">
            <Alert.Indicator>
              <AlertIcon status="danger" />
            </Alert.Indicator>
            <Alert.Content className="gap-2">
              <Alert.Title>{exitCopy.highImpactTitle(formatPercent(quote.priceImpactPct))}</Alert.Title>
              <Alert.Description>{exitCopy.highImpactDescription}</Alert.Description>
              {percent !== 25 ? (
                <Button className="self-start" onPress={onSellQuarter} size="sm" variant="secondary">
                  {exitCopy.sellQuarter}
                </Button>
              ) : null}
            </Alert.Content>
          </Alert>
        ) : null}
        {state.step === 'quoting' ? <ExitUiQuoteSkeleton /> : null}
        {quote ? <ExitUiQuoteCard quote={quote} symbol={symbol} /> : null}
        {state.step === 'quote_failed' ? (
          <View className="gap-3 rounded-3xl bg-surface p-4">
            <Notice
              description={exitProblemCopy[state.problem].description}
              status="danger"
              title={exitProblemCopy[state.problem].title}
            />
            {canRetryQuote(state.problem) ? (
              <Button onPress={onRefresh} variant="secondary">
                {exitCopy.tryAgain}
              </Button>
            ) : null}
          </View>
        ) : null}
      </View>
    </>
  )
}

function Notice({
  status,
  title,
  description,
}: {
  status: 'default' | 'accent' | 'warning' | 'danger'
  title: string
  description: string
}) {
  return (
    <Alert accessibilityLiveRegion="polite" status={status}>
      <Alert.Indicator>
        <AlertIcon status={status} />
      </Alert.Indicator>
      <Alert.Content>
        <Alert.Title>{title}</Alert.Title>
        <Alert.Description>{description}</Alert.Description>
      </Alert.Content>
    </Alert>
  )
}

function ConfirmButton({ state, onConfirm }: { state: FormState; onConfirm: () => void }) {
  // Re-render each second so the label turns to "Refresh and review" the moment the quote expires.
  const now = useNow(1_000)
  const fresh = state.step === 'ready' && isQuoteFresh(state.quoted, now)
  return (
    <Button
      accessibilityHint={exitCopy.confirmA11yHint}
      isDisabled={state.step !== 'ready'}
      onPress={() => {
        haptics.primary()
        onConfirm()
      }}
      size="lg"
    >
      {state.step === 'ready' && !fresh ? exitCopy.confirmExpired : exitCopy.confirm}
    </Button>
  )
}
