import { Button } from 'heroui-native/button'
import { Separator } from 'heroui-native/separator'
import { Tabs } from 'heroui-native/tabs'
import { Typography } from 'heroui-native/text'
import { Fragment, useState } from 'react'
import { ScrollView, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { CoinGeckoAttribution } from '@/components/coingecko-attribution'
import { EmptyState } from '@/components/empty-state'
import type { SellPercent } from '@/components/percent-picker'
import { PercentPicker } from '@/components/percent-picker'
import { BackHeader, SectionLabel } from '@/components/screen-header'
import { TokenIcon } from '@/components/token-icon'
import { TwoNumberCard } from '@/components/two-number-card'
import { percentPickerCopy } from '@/lib/copy'
import { fixtureHolding } from '@/lib/fixtures/portfolio'
import { UNKNOWN } from '@/lib/format'
import { enterUp } from '@/lib/motion'
import { isReadOnly, useViewMode } from '@/lib/view-mode'
import { exitCopy } from './exit-copy'

type Output = 'USDC' | 'SOL'

const quoteLines = [exitCopy.receive, exitCopy.priceImpact, exitCopy.minimumReceived, exitCopy.fees, exitCopy.route]

/**
 * The Exit flow's first screen (DESIGN.md §6.5) as a shell: amount and output can be chosen, the quote card
 * shows its lines without values, and Confirm stays off. Quotes and signing are Phase 3.3–3.4; the app never
 * works out a sale amount itself.
 */
export function ExitFeatureScreen({ mint }: { mint: string }) {
  const insets = useSafeAreaInsets()
  const mode = useViewMode()
  const holding = fixtureHolding(mint)
  const [percent, setPercent] = useState<SellPercent>(100)
  const [output, setOutput] = useState<Output>('USDC')

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <BackHeader>
        {holding ? <TokenIcon iconUrl={holding.iconUrl} symbol={holding.symbol} /> : null}
        <Typography accessibilityRole="header" className="flex-1" numberOfLines={1} weight="semibold">
          {holding ? exitCopy.title(holding.symbol) : exitCopy.titleUnknown}
        </Typography>
      </BackHeader>
      {!holding ? (
        <EmptyState description={exitCopy.unknownDescription} icon="coins" title={exitCopy.unknownTitle} />
      ) : isReadOnly(mode) ? (
        <EmptyState description={exitCopy.readOnlyDescription} icon="lock" title={exitCopy.readOnlyTitle} />
      ) : (
        <ScrollView
          contentContainerClassName="grow gap-6 px-4 pt-2"
          contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View className="gap-3" entering={enterUp(0)}>
            <SectionLabel title={percentPickerCopy.label} />
            <PercentPicker onChange={setPercent} value={percent} />
          </Animated.View>
          <Animated.View className="gap-3" entering={enterUp(1)}>
            <SectionLabel title={exitCopy.output} />
            <Tabs onValueChange={(next) => setOutput(next === 'SOL' ? 'SOL' : 'USDC')} value={output}>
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
          <Animated.View className="gap-3" entering={enterUp(2)}>
            <SectionLabel title={exitCopy.position} />
            <TwoNumberCard
              exitValueUsd={holding.exitValueUsd}
              gapPct={holding.gapPct}
              gapUsd={holding.gapUsd}
              grade={holding.grade}
              paperValueUsd={holding.paperValueUsd}
              size="section"
            />
          </Animated.View>
          <Animated.View className="gap-3" entering={enterUp(3)}>
            <SectionLabel title={exitCopy.quote} />
            <View className="rounded-3xl bg-surface px-4 py-1">
              {quoteLines.map((label, index) => (
                <Fragment key={label}>
                  {index > 0 ? <Separator variant="thin" /> : null}
                  <View className="min-h-12 flex-row items-center justify-between gap-3">
                    <Typography color="muted" type="body-sm">
                      {label}
                    </Typography>
                    <Typography type="body-sm" weight="semibold">
                      {UNKNOWN}
                    </Typography>
                  </View>
                </Fragment>
              ))}
            </View>
          </Animated.View>
          <Animated.View className="mt-auto gap-3" entering={enterUp(4)}>
            <Typography align="center" color="muted" type="body-xs">
              {exitCopy.quoteNote}
            </Typography>
            <Button isDisabled size="lg">
              {exitCopy.confirm}
            </Button>
            <CoinGeckoAttribution />
          </Animated.View>
        </ScrollView>
      )}
    </View>
  )
}
