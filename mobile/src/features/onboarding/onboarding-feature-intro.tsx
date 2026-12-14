import { Button } from 'heroui-native/button'
import { useThemeColor } from 'heroui-native/hooks'
import { Typography } from 'heroui-native/text'
import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'
import { BackHandler, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'
import type { SharedValue } from 'react-native-reanimated'
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { shellCopy, ShellUiExitMark } from '@/features/shell'
import { haptics } from '@/lib/haptics'
import { enterFade, enterUp } from '@/lib/motion'
import { onboardingCopy } from './onboarding-copy'
import { OnboardingUiSceneAlarm } from './ui/onboarding-ui-scene-alarm'
import { OnboardingUiSceneExit } from './ui/onboarding-ui-scene-exit'
import { OnboardingUiSceneGap } from './ui/onboarding-ui-scene-gap'

// The token screen's dotted wave (D-051), once per page, each tinted with what its page is about: the example's
// grade (Tight), the alarm, and the way out. Swiping cross-fades them, so the room changes colour with the story.
const PATTERN = require('../../../assets/images/silk-pattern.png')
const PATTERN_ASPECT = 1200 / 780
const PATTERN_OPACITY = 0.4
const PATTERN_DRIFT = 48
const patternTint = ['warning', 'danger', 'accent'] as const

const scenes: ReactNode[] = [
  <OnboardingUiSceneGap key="gap" />,
  <OnboardingUiSceneAlarm key="alarm" />,
  <OnboardingUiSceneExit key="exit" />,
]
const PAGE_COUNT = scenes.length

// The page indicator: a lime dot slides along the track and stretches between two stops (transform only).
const DOT = 8
const DOT_STEP = 16

/**
 * The introduction (DESIGN.md §6.0): three pages that swipe sideways, each a picture of the app with an example
 * and two lines of text. The picture lags behind the swipe and the text fades, so the pages read as layers.
 * `onDone` runs on "Get started" and on "Skip".
 */
export function OnboardingFeatureIntro({ onDone }: { onDone: () => void }) {
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const pager = useAnimatedRef<Animated.ScrollView>()
  const scrollX = useSharedValue(0)
  const [page, setPage] = useState(0)
  const isLast = page === PAGE_COUNT - 1

  const onScroll = useAnimatedScrollHandler((event) => {
    scrollX.value = event.contentOffset.x
  })

  function goTo(index: number) {
    setPage(index)
    pager.current?.scrollTo({ x: index * width, animated: true })
  }

  // Android's back steps back through the pages before it leaves the introduction.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (page === 0) return false
      setPage(page - 1)
      pager.current?.scrollTo({ x: (page - 1) * width, animated: true })
      return true
    })
    return () => subscription.remove()
  }, [page, pager, width])

  const skipStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      scrollX.value,
      [(PAGE_COUNT - 2) * width, (PAGE_COUNT - 1) * width],
      [1, 0],
      Extrapolation.CLAMP,
    ),
  }))

  return (
    <View className="flex-1 bg-background">
      <IntroBackdrop scrollX={scrollX} width={width} />
      <Animated.View
        className="flex-row items-center justify-between px-5"
        entering={enterFade()}
        style={{ paddingTop: insets.top + 12 }}
      >
        <View className="flex-row items-center gap-2.5">
          <ShellUiExitMark size={32} />
          <Typography className="text-lg" weight="bold">
            {shellCopy.appName}
          </Typography>
        </View>
        <Animated.View pointerEvents={isLast ? 'none' : 'auto'} style={skipStyle}>
          <Button accessibilityElementsHidden={isLast} onPress={onDone} size="sm" variant="ghost">
            {onboardingCopy.skip}
          </Button>
        </Animated.View>
      </Animated.View>

      <Animated.ScrollView
        decelerationRate="fast"
        horizontal
        onMomentumScrollEnd={(event) => setPage(Math.round(event.nativeEvent.contentOffset.x / width))}
        onScroll={onScroll}
        pagingEnabled
        ref={pager}
        scrollEventThrottle={16}
        showsHorizontalScrollIndicator={false}
        style={styles.pager}
      >
        {scenes.map((scene, index) => (
          <IntroPage index={index} key={index} scrollX={scrollX} width={width}>
            {scene}
          </IntroPage>
        ))}
      </Animated.ScrollView>

      <Animated.View className="gap-5 px-5 pt-3" entering={enterUp(3)} style={{ paddingBottom: insets.bottom + 12 }}>
        <PageDots page={page} scrollX={scrollX} width={width} />
        <Button
          onPress={() => {
            haptics.primary()
            if (isLast) onDone()
            else goTo(page + 1)
          }}
          size="lg"
        >
          {isLast ? onboardingCopy.start : onboardingCopy.next}
        </Button>
      </Animated.View>
    </View>
  )
}

type IntroPageProps = { index: number; scrollX: SharedValue<number>; width: number; children: ReactNode }

function IntroPage({ index, scrollX, width, children }: IntroPageProps) {
  const copy = onboardingCopy.pages[index]
  // -1 while the page waits on the right, 0 when it fills the screen, 1 once it has left on the left.
  const pictureStyle = useAnimatedStyle(() => {
    const offset = scrollX.value / width - index
    return {
      opacity: interpolate(offset, [-1, 0, 1], [0, 1, 0], Extrapolation.CLAMP),
      transform: [
        { translateX: interpolate(offset, [-1, 1], [-width * 0.4, width * 0.4], Extrapolation.CLAMP) },
        { scale: interpolate(offset, [-1, 0, 1], [0.86, 1, 0.86], Extrapolation.CLAMP) },
      ],
    }
  })
  const textStyle = useAnimatedStyle(() => {
    const offset = scrollX.value / width - index
    return {
      opacity: interpolate(offset, [-0.6, 0, 0.6], [0, 1, 0], Extrapolation.CLAMP),
      transform: [{ translateX: interpolate(offset, [-1, 1], [-width * 0.12, width * 0.12], Extrapolation.CLAMP) }],
    }
  })
  if (!copy) return null

  return (
    <ScrollView
      contentContainerClassName="grow justify-between gap-6 px-6 pt-2"
      contentContainerStyle={{ paddingBottom: 8, minHeight: '100%' }}
      showsVerticalScrollIndicator={false}
      style={{ width }}
    >
      <Animated.View
        accessibilityLabel={copy.visual}
        accessible
        className="flex-1 items-center justify-center"
        entering={index === 0 ? enterUp(1) : undefined}
        style={pictureStyle}
      >
        {children}
      </Animated.View>
      <Animated.View className="gap-3" entering={index === 0 ? enterUp(2) : undefined} style={textStyle}>
        <Typography className="tracking-wider uppercase" color="muted" type="body-xs" weight="semibold">
          {copy.eyebrow}
        </Typography>
        <Typography accessibilityRole="header" className="text-3xl leading-tight" weight="bold">
          {copy.title}
        </Typography>
        <Typography className="leading-relaxed" color="muted">
          {copy.body}
        </Typography>
      </Animated.View>
    </ScrollView>
  )
}

function IntroBackdrop({ scrollX, width }: { scrollX: SharedValue<number>; width: number }) {
  const colors = useThemeColor([...patternTint])
  return (
    <View className="absolute inset-x-0 top-0" pointerEvents="none">
      {colors.map((tint, index) => (
        <BackdropLayer index={index} key={patternTint[index]} scrollX={scrollX} tint={tint} width={width} />
      ))}
    </View>
  )
}

type BackdropLayerProps = { index: number; scrollX: SharedValue<number>; tint: string; width: number }

function BackdropLayer({ index, scrollX, tint, width }: BackdropLayerProps) {
  const style = useAnimatedStyle(() => {
    const offset = scrollX.value / width - index
    return {
      opacity: interpolate(offset, [-1, 0, 1], [0, PATTERN_OPACITY, 0], Extrapolation.CLAMP),
      // The wave drifts a little against the swipe, slower than the pictures: the farthest layer.
      transform: [
        {
          translateX: interpolate(
            scrollX.value,
            [0, (PAGE_COUNT - 1) * width],
            [0, -PATTERN_DRIFT],
            Extrapolation.CLAMP,
          ),
        },
      ],
    }
  })
  return (
    <Animated.Image
      accessibilityElementsHidden
      importantForAccessibility="no"
      source={PATTERN}
      style={[
        styles.pattern,
        { width: width + PATTERN_DRIFT, height: (width + PATTERN_DRIFT) / PATTERN_ASPECT, tintColor: tint },
        style,
      ]}
    />
  )
}

function PageDots({ page, scrollX, width }: { page: number; scrollX: SharedValue<number>; width: number }) {
  const indicatorStyle = useAnimatedStyle(() => {
    const position = scrollX.value / width
    const between = position - Math.floor(position)
    return {
      transform: [
        { translateX: position * DOT_STEP },
        // Stretches to twice its width halfway between two stops; at rest it is a dot again.
        { scaleX: 1 + Math.sin(between * Math.PI) },
      ],
    }
  })

  return (
    <View
      accessibilityLabel={onboardingCopy.pageOf(page + 1, PAGE_COUNT)}
      accessible
      className="flex-row self-center"
      style={{ gap: DOT_STEP - DOT }}
    >
      {scenes.map((_, index) => (
        <View className="rounded-full bg-surface-tertiary" key={index} style={{ width: DOT, height: DOT }} />
      ))}
      <Animated.View className="absolute left-0 rounded-full bg-accent" style={[styles.dot, indicatorStyle]} />
    </View>
  )
}

const styles = StyleSheet.create({
  pager: { flexGrow: 1 },
  pattern: { position: 'absolute', top: 0, left: 0 },
  dot: { width: DOT, height: DOT },
})
