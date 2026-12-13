import { router, useIsFocused } from 'expo-router'
import { Typography } from 'heroui-native/text'
import { cn } from 'heroui-native/utils'
import { FlatList, View } from 'react-native'
import Animated, { SharedTransitionBoundary } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { CoinGeckoAttribution } from '@/components/coingecko-attribution'
import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { HOLDING_ROW_HEIGHT, HoldingRow } from '@/components/holding-row'
import { ListDivider } from '@/components/list-divider'
import { OfflineBanner } from '@/components/offline-banner'
import { ScreenTitle, SectionLabel } from '@/components/screen-header'
import { TimeAgo } from '@/components/time-ago'
import { TwoNumberCard } from '@/components/two-number-card'
import { useAlarms } from '@/features/alarms'
import { useTabBarSpace } from '@/features/shell'
import type { Holding, Portfolio } from '@/lib/api/contract'
import { commonCopy } from '@/lib/copy'
import type { DataView } from '@/lib/data-view'
import { FIXTURE_SAMPLE_WALLET } from '@/lib/fixtures/portfolio'
import { minutesSince } from '@/lib/format'
import { enterFade, enterUp, tokenGradeTag, tokenIconTag } from '@/lib/motion'
import { useNow } from '@/lib/use-now'
import type { ViewMode } from '@/lib/view-mode'
import { setViewMode, useViewMode } from '@/lib/view-mode'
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
  const isFocused = useIsFocused()
  const view = usePortfolio(mode.address)
  const { rules } = useAlarms()
  const holdings = view.status === 'ready' ? view.data.holdings : []
  const lastIndex = holdings.length - 1

  return (
    // Only the screen in front may hand its token icon and grade chip to the next screen.
    <SharedTransitionBoundary isActive={isFocused}>
      <FlatList
        ItemSeparatorComponent={Separator}
        ListEmptyComponent={<PortfolioBody view={view} />}
        ListFooterComponent={
          view.status === 'ready' && holdings.length > 0 ? (
            <Footer portfolio={view.data} updatedAt={view.updatedAt} />
          ) : undefined
        }
        ListHeaderComponent={<Header mode={mode} view={view} />}
        className="flex-1 bg-background"
        contentContainerStyle={{ paddingBottom: tabBarSpace + 8, paddingHorizontal: 16, paddingTop: insets.top + 8 }}
        data={holdings}
        initialNumToRender={STAGGERED_ROWS}
        keyExtractor={(holding) => holding.mint}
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
            <Row holding={item} isArmed={rules.some((rule) => rule.enabled && rule.mint === item.mint)} />
          </Animated.View>
        )}
        showsVerticalScrollIndicator={false}
      />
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
      sharedTags={{ icon: tokenIconTag(holding.mint), grade: tokenGradeTag(holding.mint) }}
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
    <View className="gap-4 pb-3">
      <ScreenTitle title={portfolioCopy.title} trailing={<PortfolioUiWalletChip mode={mode} />} />
      <PortfolioUiModeBanner mode={mode} />
      {isReady && view.isOffline ? <OfflineBanner updatedAt={view.updatedAt} /> : null}
      {view.status === 'loading' ? <PortfolioUiHeroSkeleton /> : null}
      {hasHoldings ? (
        <Animated.View className="gap-6" entering={enterUp(0)}>
          <TwoNumberCard
            className="pt-2"
            dimmed={ageMinutes !== undefined && ageMinutes >= DIM_AFTER_MINUTES}
            exitValueUsd={view.data.exitTotalUsd}
            gapPct={view.data.gapPct}
            gapUsd={view.data.gapUsd}
            paperValueUsd={view.data.paperTotalUsd}
            variant="plain"
          />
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
  const mode = useViewMode()
  if (view.status === 'loading') return <PortfolioUiRowsSkeleton />
  if (view.status === 'error') return <ErrorState message={view.message} onRetry={view.retry} />
  return (
    <Animated.View entering={enterFade()}>
      <EmptyState
        action={
          mode?.kind === 'sample'
            ? undefined
            : {
                label: portfolioCopy.emptyAction,
                onPress: () => setViewMode({ kind: 'sample', ...FIXTURE_SAMPLE_WALLET }),
              }
        }
        description={portfolioCopy.emptyDescription}
        icon="wallet"
        title={portfolioCopy.emptyTitle}
      />
      <CoinGeckoAttribution />
    </Animated.View>
  )
}

function Footer({ portfolio, updatedAt }: { portfolio: Portfolio; updatedAt: number }) {
  return (
    <Animated.View className="items-center gap-1 pt-5" entering={enterFade(420)}>
      {/* The server leaves dust out and reports the count; the hide-dust switch starts steering it in Phase 2.2. */}
      {portfolio.dustHiddenCount > 0 ? (
        <Typography align="center" color="muted" type="body-xs">
          {portfolioCopy.dustHidden(portfolio.dustHiddenCount)}
        </Typography>
      ) : null}
      <TimeAgo align="center" color="muted" template={commonCopy.updated} type="body-xs" value={updatedAt} />
      <Typography align="center" color="muted" type="body-xs">
        {commonCopy.fixtureNote}
      </Typography>
      <CoinGeckoAttribution />
    </Animated.View>
  )
}
