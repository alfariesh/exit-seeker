import { BlurTargetView } from 'expo-blur'
import { useIsFocused } from 'expo-router'
import { Separator } from 'heroui-native/separator'
import { Typography } from 'heroui-native/text'
import type { ComponentRef } from 'react'
import { Fragment, useRef, useState } from 'react'
import { ScrollView, View } from 'react-native'
import Animated, { SharedTransitionBoundary } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { CoinGeckoAttribution } from '@/components/coingecko-attribution'
import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { GradeChip } from '@/components/grade-chip'
import { OfflineBanner } from '@/components/offline-banner'
import { BackHeader, SectionLabel } from '@/components/screen-header'
import { SignalRow } from '@/components/signal-row'
import { TimeAgo } from '@/components/time-ago'
import { TokenIcon } from '@/components/token-icon'
import { TwoNumberCard } from '@/components/two-number-card'
import { commonCopy } from '@/lib/copy'
import type { TokenDetail } from '@/lib/fixtures/tokens'
import { enterFade, enterUp, sharedMove, tokenGradeTag, tokenIconTag } from '@/lib/motion'
import { useDeferredMount } from '@/lib/use-deferred-mount'
import type { ViewMode } from '@/lib/view-mode'
import { isReadOnly, useViewMode } from '@/lib/view-mode'
import { useToken, useTokenPreview } from './data-access/use-token'
import { signalLines } from './signal-copy'
import { gradeSummaryCopy, tokenCopy } from './token-copy'
import { TokenUiAlarmEditor } from './ui/token-ui-alarm-editor'
import { TokenUiChart } from './ui/token-ui-chart'
import { TokenUiFooter } from './ui/token-ui-footer'
import { TokenUiPnl } from './ui/token-ui-pnl'
import { TokenUiPools } from './ui/token-ui-pools'
import { TokenUiSkeleton } from './ui/token-ui-skeleton'

export function TokenFeatureScreen({ mint }: { mint: string }) {
  const insets = useSafeAreaInsets()
  const isFocused = useIsFocused()
  const mode = useViewMode()
  const view = useToken(mint)
  const preview = useTokenPreview(mint)
  const blurTarget = useRef<ComponentRef<typeof View> | null>(null)
  const [footerHeight, setFooterHeight] = useState(96)

  const token = view.status === 'ready' ? view.data : null
  const symbol = token?.symbol ?? preview?.symbol
  const name = token?.name ?? preview?.name ?? tokenCopy.unknownName
  const hasPosition = Boolean(token?.position)

  return (
    <View className="flex-1 bg-background">
      <SharedTransitionBoundary isActive={isFocused}>
        {/* The title bar and the position card are where the row's icon and grade chip land, so they are in
            place from the first frame and are never faded: a shared element takes on the opacity of the views
            around its target. Everything below rises in after them. */}
        <View style={{ paddingTop: insets.top }}>
          <BackHeader>
            {symbol ? (
              <TokenIcon iconUrl={token?.iconUrl ?? preview?.iconUrl} sharedTag={tokenIconTag(mint)} symbol={symbol} />
            ) : null}
            <Animated.View className="flex-1" entering={enterFade()}>
              <Typography accessibilityRole="header" numberOfLines={1} weight="semibold">
                {name}
              </Typography>
              {symbol ? (
                <Typography color="muted" numberOfLines={1} type="body-xs">
                  {symbol}
                </Typography>
              ) : null}
            </Animated.View>
          </BackHeader>
        </View>
        <BlurTargetView ref={blurTarget} style={{ flex: 1 }}>
          <ScrollView
            contentContainerClassName="gap-6 px-4 pt-2"
            contentContainerStyle={{ paddingBottom: footerHeight + 16 }}
            showsVerticalScrollIndicator={false}
          >
            {view.status === 'loading' ? <TokenUiSkeleton /> : null}
            {view.status === 'error' ? <ErrorState message={view.message} onRetry={view.retry} /> : null}
            {view.status === 'ready' && view.isOffline ? <OfflineBanner updatedAt={view.updatedAt} /> : null}
            {view.status === 'ready' && (!token || !token.position) ? (
              <View>
                <EmptyState description={tokenCopy.emptyDescription} icon="coins" title={tokenCopy.emptyTitle} />
                <CoinGeckoAttribution />
              </View>
            ) : null}
            {token?.position ? (
              <TokenBody mint={mint} mode={mode} position={token.position} token={token} updatedAt={token.updatedAt} />
            ) : null}
          </ScrollView>
        </BlurTargetView>
        <TokenUiFooter
          blurTarget={blurTarget}
          grade={token?.grade}
          hasPosition={hasPosition}
          mint={mint}
          mode={mode}
          onHeight={setFooterHeight}
        />
      </SharedTransitionBoundary>
    </View>
  )
}

type TokenBodyProps = {
  mint: string
  mode: ViewMode | null
  token: TokenDetail
  position: NonNullable<TokenDetail['position']>
  updatedAt: string
}

function TokenBody({ mint, mode, token, position, updatedAt }: TokenBodyProps) {
  // Chart, pools, PnL and the alarm editor start below the fold; they mount once the screen is already opening.
  const showRest = useDeferredMount()
  const lines = signalLines(token.signals)
  const confidence = tokenCopy.confidence(token.confidence)

  return (
    <>
      <View className="gap-3">
        <TwoNumberCard
          exitValueUsd={position.exitValueUsd}
          gapPct={position.gapPct}
          gapUsd={position.gapUsd}
          grade={token.grade}
          paperValueUsd={position.paperValueUsd}
          size="section"
          trailing={
            <Animated.View sharedTransitionStyle={sharedMove} sharedTransitionTag={tokenGradeTag(mint)}>
              <GradeChip grade={token.grade} />
            </Animated.View>
          }
        />
        <Animated.View className="gap-0.5 px-1" entering={enterUp(1)}>
          <Typography type="body-sm">{gradeSummaryCopy[token.grade]}</Typography>
          {confidence ? (
            <Typography color="muted" type="body-xs">
              {confidence}
            </Typography>
          ) : null}
        </Animated.View>
      </View>

      <Animated.View className="gap-3" entering={enterUp(2)}>
        <SectionLabel title={tokenCopy.why} />
        <View className="rounded-3xl bg-surface px-4 py-1">
          {lines.length === 0 ? (
            <Typography className="py-3" color="muted" type="body-sm">
              {tokenCopy.whyEmpty}
            </Typography>
          ) : (
            lines.map((line, index) => (
              <Fragment key={line.id}>
                {index > 0 ? <Separator variant="thin" /> : null}
                <SignalRow icon={line.icon} segments={line.segments} tone={line.tone} />
              </Fragment>
            ))
          )}
        </View>
      </Animated.View>

      {showRest ? <TokenRest mint={mint} mode={mode} token={token} updatedAt={updatedAt} /> : null}
    </>
  )
}

function TokenRest({ mint, mode, token, updatedAt }: Omit<TokenBodyProps, 'position'>) {
  return (
    <>
      <Animated.View entering={enterUp(0)}>
        <TokenUiChart change24hPct={token.change24hPct} chart={token.chart} priceUsd={token.priceUsd} />
      </Animated.View>

      <Animated.View className="gap-3" entering={enterUp(1)}>
        <SectionLabel
          title={tokenCopy.pools}
          trailing={
            <Typography color="muted" type="body-xs">
              {tokenCopy.poolsCaption}
            </Typography>
          }
        />
        <TokenUiPools pools={token.pools} />
      </Animated.View>

      <Animated.View className="gap-3" entering={enterUp(2)}>
        <SectionLabel title={tokenCopy.pnl} />
        <TokenUiPnl pnl={token.pnl} />
      </Animated.View>

      <Animated.View className="gap-3" entering={enterUp(3)}>
        <SectionLabel title={tokenCopy.alarm} />
        {isReadOnly(mode) ? (
          <View className="rounded-3xl bg-surface p-4">
            <Typography color="muted" type="body-sm">
              {tokenCopy.alarmReadOnly}
            </Typography>
          </View>
        ) : (
          <TokenUiAlarmEditor mint={mint} />
        )}
      </Animated.View>

      <Animated.View className="items-center gap-1" entering={enterFade(200)}>
        <TimeAgo align="center" color="muted" template={commonCopy.updated} type="body-xs" value={updatedAt} />
        <Typography align="center" color="muted" type="body-xs">
          {commonCopy.fixtureNote}
        </Typography>
        <CoinGeckoAttribution />
      </Animated.View>
    </>
  )
}
