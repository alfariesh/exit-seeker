import { useIsFocused } from 'expo-router'
import { Alert } from 'heroui-native/alert'
import type { BottomSheetRef } from 'heroui-native/bottom-sheet'
import { Typography } from 'heroui-native/text'
import { Fragment, useRef, useState } from 'react'
import { useWindowDimensions, View } from 'react-native'
import Animated, {
  Extrapolation,
  interpolate,
  SharedTransitionBoundary,
  useAnimatedStyle,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AlertIcon } from '@/components/alert-icon'
import { CoinGeckoAttribution } from '@/components/coingecko-attribution'
import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { GLASS_FADE, GlassTarget, useGlassTarget } from '@/components/glass-bar'
import { GradeChip } from '@/components/grade-chip'
import { ListDivider } from '@/components/list-divider'
import { Money } from '@/components/money'
import { OfflineBanner } from '@/components/offline-banner'
import { BACK_HEADER_HEIGHT, BackHeader, FloatingHeader, SectionLabel } from '@/components/screen-header'
import { SignalRow } from '@/components/signal-row'
import { TimeAgo } from '@/components/time-ago'
import { TokenIcon } from '@/components/token-icon'
import { AlarmsFeatureRuleEditor, isPayoutMint, useAlarmRules } from '@/features/alarms'
import { CoachTarget, useCoachTour } from '@/features/coach'
import type { TokenBlock, TokenDetail } from '@/lib/api/contract'
import { commonCopy, stateCopy, valueCopy } from '@/lib/copy'
import { formatTimeAgo, minutesSince } from '@/lib/format'
import {
  enterFade,
  enterUp,
  sharedMove,
  tokenExitTag,
  tokenGradeTag,
  tokenIconTag,
  tokenPaperTag,
  tokenSymbolTag,
} from '@/lib/motion'
import { useScrollY } from '@/lib/use-scroll-y'
import { useDeferredMount } from '@/lib/use-deferred-mount'
import { useNow } from '@/lib/use-now'
import type { ViewMode } from '@/lib/view-mode'
import { isReadOnly, useViewMode } from '@/lib/view-mode'
import { useToken, useTokenPreview } from './data-access/use-token'
import { signalLines } from './signal-copy'
import type { InfoTopic } from './token-copy'
import { tokenCopy } from './token-copy'
import { TokenUiChart } from './ui/token-ui-chart'
import { TokenUiFooter } from './ui/token-ui-footer'
import {
  HERO_ICON_CENTER_Y,
  HERO_ICON_SIZE,
  TokenUiHero,
  TokenUiHeroNumbers,
  TokenUiHeroSkeleton,
} from './ui/token-ui-hero'
import { TokenUiInfoButton, TokenUiInfoSheet } from './ui/token-ui-info'
import { TokenUiPnl } from './ui/token-ui-pnl'
import { TokenUiPools } from './ui/token-ui-pools'
import { TokenUiSkeleton } from './ui/token-ui-skeleton'

// DESIGN.md §7: values older than 15 minutes are dimmed.
const DIM_AFTER_MINUTES = 15

// Blocks whose loss thins out the "Why" list; the others have a block of their own that says so.
const SIGNAL_BLOCKS: TokenBlock[] = ['security', 'holders']

// The arc starts under the back button's row, with a little air above it.
const HERO_TOP = 52
// The title bar's place for the icon: a `TokenIcon` of size `md`, after the 4 dp inset, the 48 dp back button
// and the 4 dp gap of `BackHeader`.
const SLOT_SIZE = 40
const SLOT_CENTER_X = 4 + 48 + 4 + SLOT_SIZE / 2

export function TokenFeatureScreen({ mint }: { mint: string }) {
  const insets = useSafeAreaInsets()
  const isFocused = useIsFocused()
  const mode = useViewMode()
  const wallet = mode?.address ?? null
  const view = useToken(mint, wallet)
  const preview = useTokenPreview(mint, wallet)
  const [glassTarget, setGlassTarget] = useGlassTarget()
  const { scrollY, onScroll } = useScrollY()
  const infoSheet = useRef<BottomSheetRef>(null)
  const [infoTopic, setInfoTopic] = useState<InfoTopic>('exitValue')
  const [footerHeight, setFooterHeight] = useState(96)
  const [headerHeight, setHeaderHeight] = useState(insets.top + BACK_HEADER_HEIGHT)

  const token = view.status === 'ready' ? view.data : null
  const symbol = token?.symbol ?? preview?.symbol
  const name = token?.name ?? preview?.name ?? tokenCopy.unknownName
  const grade = view.status === 'ready' ? (token?.grade ?? null) : preview?.grade
  const position = token && !token.unavailable.includes('position') ? token.position : null
  // While the detail loads, the row that was tapped already has the two numbers: they are shown at once, and
  // the row's amounts land on them.
  const values = view.status === 'loading' ? preview : position
  const exitValueUsd = values?.exitValueUsd
  const heroTags = { symbol: tokenSymbolTag(mint), exit: tokenExitTag(mint), paper: tokenPaperTag(mint) }
  const estimate = token ? tokenCopy.estimateLine(token.method, token.confidence) : null
  const hasExitValue = exitValueUsd !== null && exitValueUsd !== undefined && grade !== 'unpriced'
  const now = useNow()
  const ageMinutes = view.status === 'ready' ? minutesSince(view.updatedAt, now) : undefined
  useCoachTour('token', token !== null)

  const showInfo = (topic: InfoTopic) => {
    setInfoTopic(topic)
    infoSheet.current?.present()
  }

  // The icon is drawn once, above the scrolling content. It rests inside the arc and, as the content scrolls,
  // shrinks into the title bar, where the name and the exit value then appear beside it (D-051).
  const { width } = useWindowDimensions()
  const contentTop = insets.top + HERO_TOP
  const iconRestY = contentTop + HERO_ICON_CENTER_Y
  const slotCenterY = insets.top + (headerHeight - insets.top) / 2
  // The icon rises with the content until it reaches its place in the title bar.
  const collapse = iconRestY - slotCenterY
  const iconStyle = useAnimatedStyle(() => {
    const moved = interpolate(scrollY.value, [0, collapse], [0, 1], Extrapolation.CLAMP)
    return {
      transform: [
        { translateX: (SLOT_CENTER_X - width / 2) * moved },
        { translateY: (slotCenterY - iconRestY) * moved },
        { scale: 1 - (1 - SLOT_SIZE / HERO_ICON_SIZE) * moved },
      ],
    }
  })
  const titleStyle = useAnimatedStyle(() => {
    const shown = interpolate(scrollY.value, [collapse * 0.7, collapse], [0, 1], Extrapolation.CLAMP)
    return { opacity: shown, transform: [{ translateY: (1 - shown) * 6 }] }
  })

  return (
    <View className="flex-1 bg-background">
      <SharedTransitionBoundary isActive={isFocused}>
        <GlassTarget ref={setGlassTarget} style={{ flex: 1 }}>
          <Animated.ScrollView
            contentContainerClassName="gap-6 px-4"
            contentContainerStyle={{
              paddingBottom: footerHeight + GLASS_FADE + 8,
              paddingTop: contentTop,
            }}
            onScroll={onScroll}
            showsVerticalScrollIndicator={false}
          >
            {/* The hero is the first thing in every state: the row's icon lands inside its arc, so it is in
                place from the first frame and is never faded. */}
            <CoachTarget id="token.hero" radius={24}>
              <TokenUiHero
                bleedTop={contentTop}
                gapPct={hasExitValue ? values?.gapPct : null}
                grade={grade}
                name={name}
                scrollY={scrollY}
                symbol={symbol}
                tags={heroTags}
              >
                {view.status === 'loading' && !values ? <TokenUiHeroSkeleton /> : null}
                {values ? (
                  <TokenUiHeroNumbers
                    dimmed={ageMinutes !== undefined && ageMinutes >= DIM_AFTER_MINUTES}
                    estimate={estimate}
                    info={hasExitValue ? <TokenUiInfoButton onPress={showInfo} topic="exitValue" /> : null}
                    grade={grade}
                    tags={heroTags}
                    values={values}
                  />
                ) : null}
              </TokenUiHero>
            </CoachTarget>
            {view.status === 'loading' ? (
              <View className="gap-6">
                <TokenUiSkeleton />
                <CoinGeckoAttribution />
              </View>
            ) : null}
            {view.status === 'error' ? (
              <View>
                <ErrorState message={view.message} onRetry={view.retry} />
                <CoinGeckoAttribution />
              </View>
            ) : null}
            {view.status === 'ready' && view.isOffline ? <OfflineBanner updatedAt={view.updatedAt} /> : null}
            {view.status === 'ready' && view.refreshError ? (
              <RefreshFailed message={view.refreshError} updatedAt={view.updatedAt} />
            ) : null}
            {view.status === 'ready' && !token ? (
              <View>
                <EmptyState description={tokenCopy.emptyDescription} icon="coins" title={tokenCopy.emptyTitle} />
                <CoinGeckoAttribution />
              </View>
            ) : null}
            {view.status === 'ready' && token ? (
              <TokenBody
                mint={mint}
                mode={mode}
                onInfo={showInfo}
                token={token}
                updatedAt={view.updatedAt}
                wallet={wallet}
              />
            ) : null}
          </Animated.ScrollView>
        </GlassTarget>
        {/* The title bar is where the row's grade chip lands, so the chip is in place from the first frame and
            is never faded: a shared element takes on the opacity of the views around its target. */}
        <FloatingHeader onHeight={setHeaderHeight} scrollY={scrollY} target={glassTarget}>
          <BackHeader
            trailing={
              grade ? (
                <Animated.View sharedTransitionStyle={sharedMove} sharedTransitionTag={tokenGradeTag(mint)}>
                  <GradeChip grade={grade} />
                </Animated.View>
              ) : null
            }
          >
            <View style={{ width: SLOT_SIZE, height: SLOT_SIZE }} />
            {/* The hero's name is the screen's heading for screen readers; this one only repeats it. */}
            <Animated.View className="flex-1" importantForAccessibility="no-hide-descendants" style={titleStyle}>
              <Typography numberOfLines={1} weight="semibold">
                {name}
              </Typography>
              {hasExitValue ? (
                <View className="flex-row items-baseline gap-1">
                  <Typography color="muted" numberOfLines={1} type="body-xs">
                    {valueCopy.exitValue}
                  </Typography>
                  <Money face="text" numberOfLines={1} type="body-xs" value={exitValueUsd} weight="medium" />
                </View>
              ) : symbol ? (
                <Typography color="muted" numberOfLines={1} type="body-xs">
                  {symbol}
                </Typography>
              ) : null}
            </Animated.View>
          </BackHeader>
        </FloatingHeader>
        {symbol ? (
          <Animated.View
            pointerEvents="none"
            style={[
              { position: 'absolute', left: (width - HERO_ICON_SIZE) / 2, top: iconRestY - HERO_ICON_SIZE / 2 },
              iconStyle,
            ]}
          >
            <TokenIcon
              iconUrl={token?.iconUrl ?? preview?.iconUrl}
              sharedTag={tokenIconTag(mint)}
              size="xl"
              symbol={symbol}
            />
          </Animated.View>
        ) : null}
        <TokenUiFooter
          grade={view.status === 'ready' ? (token?.grade ?? null) : undefined}
          hasPosition={Boolean(token?.position)}
          mint={mint}
          mode={mode}
          onHeight={setFooterHeight}
          target={glassTarget}
        />
        <TokenUiInfoSheet sheetRef={infoSheet} topic={infoTopic} />
      </SharedTransitionBoundary>
    </View>
  )
}

type TokenBodyProps = {
  mint: string
  mode: ViewMode | null
  wallet: string | null
  token: TokenDetail
  updatedAt: number
  onInfo: (topic: InfoTopic) => void
}

function TokenBody({ mint, mode, wallet, token, updatedAt, onInfo }: TokenBodyProps) {
  // Chart, pools, PnL and the alarm editor start below the fold; they mount once the screen is already opening.
  const showRest = useDeferredMount()
  const lines = signalLines(token.signals)
  const missingSignals = token.unavailable.filter((block) => SIGNAL_BLOCKS.includes(block))

  return (
    <>
      {/* A held position's numbers are in the hero above. */}
      {token.unavailable.includes('position') ? (
        <Note>{tokenCopy.positionUnavailable}</Note>
      ) : token.position ? null : (
        <Note>{wallet ? tokenCopy.notHeld(token.symbol) : tokenCopy.noWallet}</Note>
      )}

      <Animated.View className="gap-1" entering={enterUp(2)}>
        <CoachTarget id="token.why" radius={24}>
          <SectionLabel title={tokenCopy.why} trailing={<TokenUiInfoButton onPress={onInfo} topic="why" />} />
          <View className="rounded-3xl bg-surface py-1">
            {lines.length === 0 ? (
              <Typography className="px-4 py-3" color="muted" type="body-sm">
                {token.method === 'known_liquid' ? tokenCopy.whyNone : tokenCopy.whyEmpty}
              </Typography>
            ) : (
              lines.map((line, index) => (
                <Fragment key={line.id}>
                  {index > 0 ? <ListDivider inset="signal" /> : null}
                  <SignalRow icon={line.icon} segments={line.segments} tone={line.tone} />
                </Fragment>
              ))
            )}
            {missingSignals.length > 0 ? (
              <>
                {lines.length > 0 ? <ListDivider inset="full" /> : null}
                <Typography className="px-4 py-3" color="muted" type="body-xs">
                  {tokenCopy.whyPartlyUnavailable(missingSignals.map((block) => tokenCopy.blockName[block]).join(', '))}
                </Typography>
              </>
            ) : null}
          </View>
        </CoachTarget>
      </Animated.View>

      {showRest ? (
        <TokenRest mint={mint} mode={mode} onInfo={onInfo} token={token} updatedAt={updatedAt} wallet={wallet} />
      ) : null}
    </>
  )
}

function TokenRest({ mint, mode, wallet, token, updatedAt, onInfo }: TokenBodyProps) {
  // A token sold since its alarm was armed still shows the editor, so the alarm can be switched off or removed.
  const hasRule = useAlarmRules().some((rule) => rule.mint === mint)
  return (
    <>
      <Animated.View entering={enterUp(0)}>
        <TokenUiChart
          change24hPct={token.change24hPct}
          isPriceUnavailable={token.unavailable.includes('token')}
          mint={mint}
          priceUsd={token.priceUsd}
        />
      </Animated.View>

      <Animated.View className="gap-1" entering={enterUp(1)}>
        <SectionLabel
          title={tokenCopy.pools}
          trailing={
            <View className="flex-row items-center gap-3">
              <Typography color="muted" type="body-xs">
                {tokenCopy.poolsCaption}
              </Typography>
              <TokenUiInfoButton onPress={onInfo} topic="pools" />
            </View>
          }
        />
        <TokenUiPools isUnavailable={token.unavailable.includes('pools')} pools={token.pools} />
      </Animated.View>

      {wallet ? (
        <Animated.View className="gap-1" entering={enterUp(2)}>
          <SectionLabel title={tokenCopy.pnl} trailing={<TokenUiInfoButton onPress={onInfo} topic="pnl" />} />
          <TokenUiPnl isUnavailable={token.unavailable.includes('pnl')} pnl={token.pnl} />
        </Animated.View>
      ) : null}

      {token.position || hasRule ? (
        <Animated.View className="gap-1" entering={enterUp(3)}>
          <SectionLabel title={tokenCopy.alarm} />
          {isPayoutMint(mint) && !hasRule ? (
            <Note>{tokenCopy.alarmNotForPayout}</Note>
          ) : isReadOnly(mode) ? (
            <Note>{tokenCopy.alarmReadOnly}</Note>
          ) : (
            <AlarmsFeatureRuleEditor isHeld={token.position !== null} mint={mint} symbol={token.symbol} />
          )}
        </Animated.View>
      ) : null}

      <Animated.View className="items-center gap-1" entering={enterFade(200)}>
        <TimeAgo align="center" color="muted" template={commonCopy.updated} type="body-xs" value={updatedAt} />
        <CoinGeckoAttribution />
      </Animated.View>
    </>
  )
}

function Note({ children }: { children: string }) {
  return (
    <View className="rounded-3xl bg-surface p-4">
      <Typography color="muted" type="body-sm">
        {children}
      </Typography>
    </View>
  )
}

/** A refresh failed while online: the detail on screen is still the last good one, with its age. */
function RefreshFailed({ message, updatedAt }: { message: string; updatedAt: number }) {
  const now = useNow()
  return (
    <Alert accessibilityLiveRegion="polite" status="warning">
      <Alert.Indicator>
        <AlertIcon status="warning" />
      </Alert.Indicator>
      <Alert.Content>
        <Alert.Title>{stateCopy.refreshFailed(formatTimeAgo(updatedAt, now))}</Alert.Title>
        <Alert.Description>{message}</Alert.Description>
      </Alert.Content>
    </Alert>
  )
}
