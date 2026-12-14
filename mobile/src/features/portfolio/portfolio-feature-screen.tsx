import { router, useIsFocused } from 'expo-router'
import { useStore } from '@nanostores/react'
import type { BottomSheetRef } from 'heroui-native/bottom-sheet'
import { Alert } from 'heroui-native/alert'
import { Button } from 'heroui-native/button'
import { useThemeColor } from 'heroui-native/hooks'
import { Typography } from 'heroui-native/text'
import { cn } from 'heroui-native/utils'
import { useRef, useState } from 'react'
import { RefreshControl, View } from 'react-native'
import Animated, { SharedTransitionBoundary } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AlertIcon } from '@/components/alert-icon'
import { CoinGeckoAttribution } from '@/components/coingecko-attribution'
import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { HOLDING_ROW_HEIGHT, HoldingRow } from '@/components/holding-row'
import { ListDivider } from '@/components/list-divider'
import { OfflineBanner } from '@/components/offline-banner'
import { ScreenTitle, SectionLabel, TabScreen } from '@/components/screen-header'
import { TimeAgo } from '@/components/time-ago'
import { TwoNumberCard } from '@/components/two-number-card'
import { AlarmsFeatureArmOffer, useAlarmRules } from '@/features/alarms'
import { CoachTarget, useCoachTour } from '@/features/coach'
import { enterSampleWallet, SamplesUiPickerSheet } from '@/features/samples'
import { $hideDust } from '@/features/settings'
import { useStatusBarSpace, useTabBarSpace } from '@/features/shell'
import type { Holding, Portfolio } from '@/lib/api/contract'
import { commonCopy, stateCopy } from '@/lib/copy'
import type { DataView } from '@/lib/data-view'
import { formatTimeAgo, minutesSince } from '@/lib/format'
import {
  enterFade,
  enterUp,
  tokenExitTag,
  tokenGradeTag,
  tokenIconTag,
  tokenPaperTag,
  tokenSymbolTag,
} from '@/lib/motion'
import { useNow } from '@/lib/use-now'
import { useScrollY } from '@/lib/use-scroll-y'
import type { ViewMode } from '@/lib/view-mode'
import { useViewMode } from '@/lib/view-mode'
import { usePortfolio } from './data-access/use-portfolio'
import { portfolioCopy } from './portfolio-copy'
import { PortfolioUiModeBanner } from './ui/portfolio-ui-mode-banner'
import { PortfolioUiHeroSkeleton, PortfolioUiRowsSkeleton } from './ui/portfolio-ui-skeleton'
import { PortfolioUiWalletChip } from './ui/portfolio-ui-wallet-chip'

// DESIGN.md §7: values older than 15 minutes are dimmed.
const DIM_AFTER_MINUTES = 15
// Rows that are on screen when the list first appears rise in one after another; the rest just appear.
const STAGGERED_ROWS = 8

export function PortfolioFeatureScreen() {
  const mode = useViewMode()
  // The root layout only shows this screen while a wallet is chosen; this covers the frame in which it is left.
  if (!mode) return null
  return <PortfolioList mode={mode} />
}

function PortfolioList({ mode }: { mode: ViewMode }) {
  const insets = useSafeAreaInsets()
  const tabBarSpace = useTabBarSpace()
  const statusBarSpace = useStatusBarSpace()
  const isFocused = useIsFocused()
  const { scrollY, onScroll } = useScrollY()
  const view = usePortfolio(mode)
  const rules = useAlarmRules()
  const [isPulling, setIsPulling] = useState(false)
  const accentColor = useThemeColor('accent')
  const surfaceColor = useThemeColor('surface')
  const holdings = view.status === 'ready' ? view.data.holdings : []
  const lastIndex = holdings.length - 1
  const refresh = view.status === 'ready' ? view.refresh : undefined
  useCoachTour('portfolio', holdings.length > 0)

  async function pullToRefresh() {
    if (!refresh) return
    setIsPulling(true)
    try {
      await refresh()
    } finally {
      setIsPulling(false)
    }
  }

  return (
    // Only the screen in front may hand its token icon and grade chip to the next screen.
    <SharedTransitionBoundary isActive={isFocused}>
      <TabScreen scrollY={scrollY} title={portfolioCopy.title}>
        <Animated.FlatList
          ItemSeparatorComponent={Separator}
          ListEmptyComponent={<PortfolioBody view={view} />}
          ListFooterComponent={
            view.status === 'ready' && holdings.length > 0 ? (
              <Footer portfolio={view.data} updatedAt={view.updatedAt} />
            ) : undefined
          }
          ListHeaderComponent={<Header mode={mode} view={view} />}
          contentContainerStyle={{ paddingBottom: tabBarSpace + 8, paddingHorizontal: 16, paddingTop: statusBarSpace }}
          data={holdings}
          initialNumToRender={STAGGERED_ROWS}
          keyExtractor={(holding) => holding.mint}
          onScroll={onScroll}
          refreshControl={
            refresh ? (
              <RefreshControl
                colors={[accentColor]}
                onRefresh={pullToRefresh}
                progressBackgroundColor={surfaceColor}
                progressViewOffset={insets.top}
                refreshing={isPulling}
              />
            ) : undefined
          }
          renderItem={({ item, index }) => (
            <Animated.View
              className={cn(
                'overflow-hidden bg-surface',
                index === 0 && 'rounded-t-3xl',
                index === lastIndex && 'rounded-b-3xl',
              )}
              entering={index < STAGGERED_ROWS ? enterUp(index + 2) : undefined}
              style={{ height: HOLDING_ROW_HEIGHT }}
            >
              <CoachTarget className="flex-1" id={index === 0 ? 'portfolio.row' : undefined} radius={24}>
                <Row holding={item} isArmed={rules.some((rule) => rule.enabled && rule.mint === item.mint)} />
              </CoachTarget>
            </Animated.View>
          )}
          showsVerticalScrollIndicator={false}
        />
      </TabScreen>
    </SharedTransitionBoundary>
  )
}

function Row({ holding, isArmed }: { holding: Holding; isArmed: boolean }) {
  return (
    <HoldingRow
      balance={holding.balance}
      exitValueUsd={holding.exitValueUsd}
      grade={holding.grade}
      iconUrl={holding.iconUrl}
      isArmed={isArmed}
      onPress={() => router.push({ pathname: '/token/[mint]', params: { mint: holding.mint } })}
      paperValueUsd={holding.paperValueUsd}
      sharedTags={{
        icon: tokenIconTag(holding.mint),
        grade: tokenGradeTag(holding.mint),
        symbol: tokenSymbolTag(holding.mint),
        exit: tokenExitTag(holding.mint),
        paper: tokenPaperTag(holding.mint),
      }}
      symbol={holding.symbol}
    />
  )
}

function Separator() {
  return (
    <View className="bg-surface">
      <ListDivider inset="token" />
    </View>
  )
}

function Header({ mode, view }: { mode: ViewMode; view: DataView<Portfolio> }) {
  const now = useNow()
  const isReady = view.status === 'ready'
  const hasHoldings = isReady && view.data.holdings.length > 0
  const ageMinutes = isReady ? minutesSince(view.updatedAt, now) : undefined

  return (
    <View className="gap-4 pb-1">
      <ScreenTitle title={portfolioCopy.title} trailing={<PortfolioUiWalletChip mode={mode} />} />
      <PortfolioUiModeBanner mode={mode} />
      {isReady && view.isOffline ? <OfflineBanner updatedAt={view.updatedAt} /> : null}
      {isReady && view.refreshError ? <RefreshFailed message={view.refreshError} updatedAt={view.updatedAt} /> : null}
      {view.status === 'loading' ? <PortfolioUiHeroSkeleton /> : null}
      {hasHoldings ? (
        <Animated.View className="gap-6" entering={enterUp(0)}>
          <CoachTarget id="portfolio.totals" radius={16}>
            <TwoNumberCard
              className="pt-2"
              dimmed={ageMinutes !== undefined && ageMinutes >= DIM_AFTER_MINUTES}
              exitValueUsd={view.data.exitTotalUsd}
              gapPct={view.data.gapPct}
              gapUsd={view.data.gapUsd}
              paperValueUsd={view.data.paperTotalUsd}
              rolling
              variant="plain"
            />
          </CoachTarget>
          {mode.kind === 'owner' ? (
            <AlarmsFeatureArmOffer address={mode.address} holdings={view.data.holdings} />
          ) : null}
          <SectionLabel
            title={portfolioCopy.holdings}
            trailing={
              <Typography color="muted" type="body-xs">
                {portfolioCopy.holdingsCount(view.data.holdings.length)}
              </Typography>
            }
          />
        </Animated.View>
      ) : null}
    </View>
  )
}

/** What fills the list when there are no rows: loading, error or empty. */
function PortfolioBody({ view }: { view: DataView<Portfolio> }) {
  const sampleSheet = useRef<BottomSheetRef>(null)
  if (view.status === 'loading')
    return (
      <View>
        <PortfolioUiRowsSkeleton />
        <CoinGeckoAttribution />
      </View>
    )
  if (view.status === 'error')
    return (
      <View>
        <ErrorState message={view.message} onRetry={view.retry} />
        <CoinGeckoAttribution />
      </View>
    )
  return (
    <Animated.View entering={enterFade()}>
      {/* Every holding may be dust: then the switch to show them is the only way to see anything. */}
      {view.data.dustHiddenCount > 0 ? <DustToggle hiddenCount={view.data.dustHiddenCount} /> : null}
      <EmptyState
        action={{ label: portfolioCopy.emptyAction, onPress: () => sampleSheet.current?.present() }}
        description={portfolioCopy.emptyDescription}
        icon="wallet"
        title={portfolioCopy.emptyTitle}
      />
      <CoinGeckoAttribution />
      <SamplesUiPickerSheet onPick={enterSampleWallet} sheetRef={sampleSheet} />
    </Animated.View>
  )
}

/** A refresh failed while online: the numbers on screen are still the last good ones, with their age. */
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

function Footer({ portfolio, updatedAt }: { portfolio: Portfolio; updatedAt: number }) {
  return (
    <Animated.View className="items-center gap-1 pt-5" entering={enterFade(420)}>
      <DustToggle hiddenCount={portfolio.dustHiddenCount} />
      <TimeAgo align="center" color="muted" template={commonCopy.updated} type="body-xs" value={updatedAt} />
      <CoinGeckoAttribution />
    </Animated.View>
  )
}

/** The same switch as Settings → Hide dust, where the user sees what it hides. Totals count dust either way. */
function DustToggle({ hiddenCount }: { hiddenCount: number }) {
  const hideDust = useStore($hideDust)
  if (hideDust && hiddenCount === 0) return null
  return (
    <View className="items-center">
      {hideDust ? (
        <Typography align="center" color="muted" type="body-xs">
          {portfolioCopy.dustHidden(hiddenCount)}
        </Typography>
      ) : null}
      <Button onPress={() => $hideDust.set(!hideDust)} size="sm" variant="ghost">
        {hideDust ? portfolioCopy.dustShow(hiddenCount) : portfolioCopy.dustHide}
      </Button>
    </View>
  )
}
