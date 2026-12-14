import { useThemeColor } from 'heroui-native/hooks'
import { Skeleton } from 'heroui-native/skeleton'
import { Typography } from 'heroui-native/text'
import { cn } from 'heroui-native/utils'
import type { ReactNode } from 'react'
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native'
import type { SharedValue } from 'react-native-reanimated'
import Animated, { Extrapolation, interpolate, useAnimatedStyle } from 'react-native-reanimated'
import { useCSSVariable } from 'uniwind'

import { EXIT_ARC_HEIGHT, ExitArc } from '@/components/exit-arc'
import { Money } from '@/components/money'
import { RollingMoney } from '@/components/rolling-money'
import { gapSentence } from '@/components/two-number-card'
import type { Grade, Holding } from '@/lib/api/contract'
import { valueCopy } from '@/lib/copy'
import { formatUsd } from '@/lib/format'
import { sharedScaleMove } from '@/lib/motion'

/** The token icon's side while it sits inside the arc (`TokenIcon` size `xl`). */
export const HERO_ICON_SIZE = 64
/** From the top of the hero to the centre of the icon: the icon stands just above the arc's base line. */
export const HERO_ICON_CENTER_Y = EXIT_ARC_HEIGHT - HERO_ICON_SIZE / 2 - 4

// The dotted wave behind the arc (D-051): one white-on-transparent image, tinted with the grade's colour so the
// only status colour on the screen still means the grade (DESIGN.md §2). It fades out before the numbers.
const PATTERN = require('../../../../assets/images/silk-pattern.png')
const PATTERN_ASPECT = 1200 / 780
const PATTERN_OPACITY = 0.45
const ARC_FADE_DISTANCE = 72

const patternColor: Record<Grade, 'accent' | 'info' | 'warning' | 'danger' | 'muted'> = {
  liquid: 'accent',
  thin: 'info',
  tight: 'warning',
  trapped: 'danger',
  no_exit: 'danger',
  unpriced: 'muted',
}

/** Tags that let the row's symbol and two amounts travel into the hero (see `lib/motion.ts`). */
export type TokenHeroTags = { symbol: string; exit: string; paper: string }

type TokenUiHeroProps = {
  name: string
  symbol: string | undefined
  /** Unknown while the detail loads: the pattern stays neutral and the arc an empty track. */
  grade: Grade | null | undefined
  /** 0..100, or null when there is no exit value to draw. */
  gapPct: number | null | undefined
  /** How far the screen's content starts below the top edge; the pattern reaches up through it. */
  bleedTop: number
  scrollY: SharedValue<number>
  tags: TokenHeroTags
  /** The numbers under the name, or their placeholder. */
  children?: ReactNode
}

/**
 * The top of the token screen: the exit meter as a half circle with room for the token icon inside it, the
 * token's name, and the two numbers. The icon itself is drawn by the screen, above the scrolling content, so it
 * can travel into the title bar.
 */
export function TokenUiHero({ name, symbol, grade, gapPct, bleedTop, scrollY, tags, children }: TokenUiHeroProps) {
  const { width } = useWindowDimensions()
  const [accent, warning, danger, muted] = useThemeColor(['accent', 'warning', 'danger', 'muted'])
  // `info` is this app's own token (DESIGN.md §2), so HeroUI's hook does not know it.
  const infoVariable = useCSSVariable('--color-info')
  const tint = { accent, info: typeof infoVariable === 'string' ? infoVariable : muted, warning, danger, muted }
  const arcStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, ARC_FADE_DISTANCE], [1, 0], Extrapolation.CLAMP),
  }))
  const showSymbol = symbol !== undefined && symbol.toLowerCase() !== name.toLowerCase()

  return (
    <View className="items-center">
      <Image
        accessibilityElementsHidden
        importantForAccessibility="no"
        source={PATTERN}
        style={{
          position: 'absolute',
          top: -bleedTop,
          // The screen pads its content by 16 dp; the pattern runs to the screen's edges.
          left: -16,
          width,
          height: width / PATTERN_ASPECT,
          opacity: PATTERN_OPACITY,
          tintColor: tint[grade ? patternColor[grade] : 'muted'],
        }}
      />
      <Animated.View style={arcStyle}>
        <ExitArc gapPct={gapPct} grade={grade ?? undefined} />
      </Animated.View>
      <View className="mt-4 max-w-full flex-row items-baseline gap-2">
        <Typography accessibilityRole="header" className="shrink text-lg" numberOfLines={1} weight="semibold">
          {name}
        </Typography>
        {showSymbol ? (
          // The row shows the symbol, so that is the word that travels here.
          <Animated.View sharedTransitionStyle={sharedScaleMove} sharedTransitionTag={tags.symbol}>
            <Typography color="muted" numberOfLines={1} type="body-sm">
              {symbol}
            </Typography>
          </Animated.View>
        ) : null}
      </View>
      {children}
    </View>
  )
}

type TokenUiHeroNumbersProps = {
  /** From the token detail, or from the portfolio already on the phone while the detail loads. */
  values: Pick<Holding, 'exitValueUsd' | 'paperValueUsd' | 'gapPct' | 'gapUsd'>
  grade: Grade | null | undefined
  /** Data older than 15 minutes is dimmed (DESIGN.md §7). */
  dimmed: boolean
  tags: TokenHeroTags
  /** One quiet line under the gap sentence: how the estimate was made. */
  estimate?: string | null
  /** Sits right of the "Exit value" label (the ⓘ that explains the term). */
  info?: ReactNode
}

/** Exit value (loud), paper value (quiet) and the gap between them as a sentence, centred under the arc. */
export function TokenUiHeroNumbers({ values, grade, dimmed, tags, estimate, info }: TokenUiHeroNumbersProps) {
  const { exitValueUsd, paperValueUsd, gapPct, gapUsd } = values
  const gapLine = gapSentence({ grade: grade ?? undefined, gapPct, gapUsd, exitValueUsd })
  const hasExitValue = exitValueUsd !== null && exitValueUsd !== undefined && grade !== 'unpriced'
  const a11yLabel = hasExitValue
    ? valueCopy.a11yTwoNumbers(formatUsd(exitValueUsd), formatUsd(paperValueUsd), gapLine ?? '')
    : (gapLine ?? undefined)

  return (
    <View className="mt-4 items-center self-stretch">
      {/* The label stays centred: the ⓘ on its right is balanced by an empty box of the same width on its left.
          The numbers below read the label out themselves. */}
      <View className="flex-row items-center gap-2">
        {info ? <View className="w-6" /> : null}
        <Typography color="muted" importantForAccessibility="no" type="body-sm">
          {valueCopy.exitValue}
        </Typography>
        {info}
      </View>
      <View accessible accessibilityLabel={a11yLabel} className="items-center self-stretch">
        <Animated.View sharedTransitionStyle={sharedScaleMove} sharedTransitionTag={tags.exit}>
          <RollingMoney
            className={cn('text-4xl leading-tight text-foreground', dimmed && 'opacity-60')}
            value={exitValueUsd}
          />
        </Animated.View>
        <View className="mt-1 flex-row items-baseline gap-2">
          <Typography color="muted" type="body-sm">
            {valueCopy.paperValue}
          </Typography>
          <Animated.View sharedTransitionStyle={sharedScaleMove} sharedTransitionTag={tags.paper}>
            <Money
              className={cn(dimmed && 'opacity-60')}
              color="muted"
              face="text"
              numberOfLines={1}
              type="body-sm"
              value={paperValueUsd}
              weight="medium"
            />
          </Animated.View>
        </View>
        {gapLine ? (
          <Typography className="mt-4" style={styles.centered} type="body-sm" weight="medium">
            {gapLine}
          </Typography>
        ) : null}
        {hasExitValue ? (
          <Typography className="mt-1 px-4" color="muted" style={styles.centered} type="body-xs">
            {estimate ?? valueCopy.estimated}
          </Typography>
        ) : null}
      </View>
    </View>
  )
}

/** The numbers' placeholder while the detail loads and the portfolio has nothing for this token. */
export function TokenUiHeroSkeleton() {
  return (
    <View className="mt-4 items-center gap-2 self-stretch">
      <Skeleton className="h-4 w-20 rounded-md" />
      <Skeleton className="h-10 w-40 rounded-xl" />
      <Skeleton className="h-4 w-36 rounded-md" />
      <Skeleton className="mt-2 h-4 w-56 rounded-md" />
    </View>
  )
}

const styles = StyleSheet.create({
  // Lines that wrap are centred like the rest of the hero.
  centered: { textAlign: 'center' },
})
