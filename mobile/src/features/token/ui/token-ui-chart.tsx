import { useThemeColor } from 'heroui-native/hooks'
import { Tabs } from 'heroui-native/tabs'
import { Typography } from 'heroui-native/text'
import { useId, useState } from 'react'
import { View } from 'react-native'
import Animated from 'react-native-reanimated'
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg'

import { Money } from '@/components/money'
import { Percent } from '@/components/percent'
import type { ChartRange, TokenDetail } from '@/lib/fixtures/tokens'
import { enterFade } from '@/lib/motion'
import { tokenCopy } from '../token-copy'
import { chartGeometry } from '../util/chart-path'

const CHART_HEIGHT = 132

const ranges: { value: ChartRange; label: string }[] = [
  { value: '24h', label: tokenCopy.range24h },
  { value: '7d', label: tokenCopy.range7d },
]

type TokenUiChartProps = Pick<TokenDetail, 'chart' | 'priceUsd' | 'change24hPct'>

/** Price, its 24 h change and a line for the chosen range. A drawing, not a tool: no axes, no touch. */
export function TokenUiChart({ chart, priceUsd, change24hPct }: TokenUiChartProps) {
  const [range, setRange] = useState<ChartRange>('24h')
  const [width, setWidth] = useState(0)
  const [lineColor] = useThemeColor(['foreground'])
  const gradientId = `chart-fill-${useId().replace(/[^a-zA-Z0-9-]/g, '')}`
  const geometry = chartGeometry(chart[range], width, CHART_HEIGHT)
  const rangeLabel = ranges.find((item) => item.value === range)?.label ?? tokenCopy.range24h

  return (
    <View className="gap-4 rounded-3xl bg-surface p-4">
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-1 gap-0.5">
          <Typography color="muted" type="body-xs">
            {tokenCopy.price}
          </Typography>
          <Money className="text-xl" numberOfLines={1} value={priceUsd} weight="semibold" />
          <View className="flex-row gap-1.5">
            <Percent color="muted" kind="change" type="body-xs" value={change24hPct} />
            <Typography color="muted" type="body-xs">
              {tokenCopy.change24h}
            </Typography>
          </View>
        </View>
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
      <View
        accessibilityLabel={tokenCopy.a11yChart(rangeLabel)}
        accessible
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        style={{ height: CHART_HEIGHT }}
      >
        {geometry ? (
          <Animated.View entering={enterFade()} key={range}>
            <Svg height={CHART_HEIGHT} width={width}>
              <Defs>
                <LinearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                  <Stop offset="0" stopColor={lineColor} stopOpacity={0.16} />
                  <Stop offset="1" stopColor={lineColor} stopOpacity={0} />
                </LinearGradient>
              </Defs>
              <Path d={geometry.area} fill={`url(#${gradientId})`} />
              <Path
                d={geometry.line}
                fill="none"
                stroke={lineColor}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.75}
              />
              <Circle cx={geometry.end.x - 3} cy={geometry.end.y} fill={lineColor} r={3} />
            </Svg>
          </Animated.View>
        ) : width > 0 ? (
          <View className="flex-1 items-center justify-center">
            <Typography color="muted" type="body-sm">
              {tokenCopy.chartEmpty}
            </Typography>
          </View>
        ) : null}
      </View>
    </View>
  )
}
