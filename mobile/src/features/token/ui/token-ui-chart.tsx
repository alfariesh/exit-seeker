import { Button } from 'heroui-native/button'
import { useThemeColor } from 'heroui-native/hooks'
import { Skeleton } from 'heroui-native/skeleton'
import { Tabs } from 'heroui-native/tabs'
import { Typography } from 'heroui-native/text'
import { useContext, useId, useState } from 'react'
import { View } from 'react-native'
import Animated, { useAnimatedReaction } from 'react-native-reanimated'
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg'
import { LineChart, LineChartDimensionsContext } from 'react-native-wagmi-charts'
import { scheduleOnRN } from 'react-native-worklets'

import { Money } from '@/components/money'
import { Percent } from '@/components/percent'
import { commonCopy } from '@/lib/copy'
import type { ChartPoint, ChartRange } from '@/lib/api/contract'
import { formatChartTime, formatUsd } from '@/lib/format'
import { enterFade } from '@/lib/motion'
import { useTokenChart } from '../data-access/use-token'
import { tokenCopy } from '../token-copy'

const CHART_HEIGHT = 132

const ranges: { value: ChartRange; label: string }[] = [
  { value: '24h', label: tokenCopy.range24h },
  { value: '7d', label: tokenCopy.range7d },
]

type TokenUiChartProps = {
  mint: string
  priceUsd: number | null
  change24hPct: number | null
  /** The token block failed upstream: price and change are unknown. */
  isPriceUnavailable: boolean
}

/**
 * Price and its 24 h change over a line for the chosen range. Touching and dragging the line reads the price and
 * time of each point; the cursor runs on the UI thread, only the two labels re-render.
 */
export function TokenUiChart({ mint, priceUsd, change24hPct, isPriceUnavailable }: TokenUiChartProps) {
  const [range, setRange] = useState<ChartRange>('24h')
  const [width, setWidth] = useState(0)
  const view = useTokenChart(mint, range)
  const points = view.status === 'ready' ? view.data.points : []
  const data = points.map((point) => ({ timestamp: point.t, value: point.priceUsd }))
  const rangeLabel = ranges.find((item) => item.value === range)?.label ?? tokenCopy.range24h

  return (
    // The text keeps the card's padding; the chart runs edge to edge so the line gets the card's full width.
    <View className="gap-4 overflow-hidden rounded-3xl bg-surface pt-4 pb-4">
      <LineChart.Provider data={data}>
        <View className="flex-row items-start justify-between gap-3 px-4">
          <PriceHeader
            change24hPct={change24hPct}
            isPriceUnavailable={isPriceUnavailable}
            points={points}
            priceUsd={priceUsd}
            range={range}
          />
          <Tabs
            onValueChange={(next) => {
              const match = ranges.find((item) => item.value === next)
              if (match) setRange(match.value)
            }}
            value={range}
          >
            <Tabs.List accessibilityLabel={tokenCopy.a11yRange}>
              <Tabs.Indicator />
              {ranges.map((item) => (
                <Tabs.Trigger className="min-h-10 px-4" key={item.value} value={item.value}>
                  <Tabs.Label>{item.label}</Tabs.Label>
                </Tabs.Trigger>
              ))}
            </Tabs.List>
          </Tabs>
        </View>
        <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={{ minHeight: CHART_HEIGHT }}>
          {view.status === 'loading' ? <Skeleton className="mx-4 rounded-xl" style={{ height: CHART_HEIGHT }} /> : null}
          {view.status === 'error' ? (
            <View className="items-center justify-center gap-3 px-6 py-2" style={{ minHeight: CHART_HEIGHT }}>
              <Typography align="center" color="muted" type="body-sm">
                {view.message}
              </Typography>
              <Button onPress={view.retry} size="sm" variant="secondary">
                {commonCopy.retry}
              </Button>
            </View>
          ) : null}
          {view.status === 'ready' && data.length < 2 ? (
            <View className="items-center justify-center" style={{ height: CHART_HEIGHT }}>
              <Typography color="muted" type="body-sm">
                {tokenCopy.chartEmpty}
              </Typography>
            </View>
          ) : null}
          {view.status === 'ready' && data.length >= 2 && width > 0 ? (
            <Line
              a11yLabel={tokenCopy.a11yChart(
                rangeLabel,
                formatUsd(points[0]?.priceUsd),
                formatUsd(points[points.length - 1]?.priceUsd),
              )}
              key={range}
              width={width}
            />
          ) : null}
        </View>
      </LineChart.Provider>
      {view.status === 'ready' && data.length >= 2 ? (
        <Typography className="px-4" color="muted" type="body-xs">
          {tokenCopy.chartHint}
        </Typography>
      ) : null}
    </View>
  )
}

function Line({ width, a11yLabel }: { width: number; a11yLabel: string }) {
  const accent = useThemeColor('accent')
  return (
    <Animated.View accessibilityLabel={a11yLabel} accessible entering={enterFade()}>
      <LineChart height={CHART_HEIGHT} width={width} yGutter={8}>
        <StaticPath color={accent} />
        <LineChart.CursorCrosshair color={accent} outerSize={28} size={10} />
      </LineChart>
    </Animated.View>
  )
}

/**
 * The line and its soft fill, drawn once from the path wagmi computes. `LineChart.Path` is not used: while the
 * line is touched it animates the width of its SVG every frame (a layout change plus a full redraw), which held
 * the Redmi 10C at about 23–34 ms a frame. Only the cursor moves now, by transform on the UI thread.
 */
function StaticPath({ color }: { color: string }) {
  const { path, area, width, height } = useContext(LineChartDimensionsContext)
  const gradientId = `chart-fill-${useId().replace(/[^a-zA-Z0-9-]/g, '')}`
  return (
    <Svg height={height} width={width}>
      <Defs>
        <LinearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity={0.28} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Path d={area} fill={`url(#${gradientId})`} />
      <Path d={path} fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />
    </Svg>
  )
}

type PriceHeaderProps = {
  points: ChartPoint[]
  range: ChartRange
  priceUsd: number | null
  change24hPct: number | null
  isPriceUnavailable: boolean
}

/**
 * The current price, or the price and time under the finger while the line is touched. The cursor runs on the UI
 * thread; the label follows through React state, one update per point crossed (at most ~100 per drag). Writing
 * the text natively on every frame was measured slower on the Redmi 10C (66 % late frames against 15 %).
 */
function PriceHeader({ points, range, priceUsd, change24hPct, isPriceUnavailable }: PriceHeaderProps) {
  const { currentIndex, isActive } = LineChart.useChart()
  const [touched, setTouched] = useState(-1)

  useAnimatedReaction(
    () => (isActive.value ? Math.round(currentIndex.value) : -1),
    (next, previous) => {
      if (next !== previous) scheduleOnRN(setTouched, next)
    },
  )

  const point = touched >= 0 ? points[Math.min(touched, points.length - 1)] : undefined

  return (
    <View className="flex-1 gap-0.5">
      <Typography color="muted" type="body-xs">
        {point ? formatChartTime(point.t, range) : tokenCopy.price}
      </Typography>
      <Money className="text-xl" numberOfLines={1} value={point ? point.priceUsd : priceUsd} weight="semibold" />
      {isPriceUnavailable ? (
        <Typography color="muted" type="body-xs">
          {tokenCopy.priceUnavailable}
        </Typography>
      ) : (
        // Hidden, not removed, while the line is touched: the card keeps its height and nothing jumps.
        <View className="flex-row gap-1.5" style={{ opacity: point ? 0 : 1 }}>
          <Percent color="muted" kind="change" type="body-xs" value={change24hPct} />
          <Typography color="muted" type="body-xs">
            {tokenCopy.change24h}
          </Typography>
        </View>
      )}
    </View>
  )
}
