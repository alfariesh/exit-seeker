import { useStore } from '@nanostores/react'
import { Button } from 'heroui-native/button'
import { useThemeColor } from 'heroui-native/hooks'
import { Typography } from 'heroui-native/text'
import { useEffect, useRef, useState } from 'react'
import type { HostInstance } from 'react-native'
import { AccessibilityInfo, BackHandler, StyleSheet, View } from 'react-native'
import Animated, { Easing, FadeIn, FadeInDown, FadeInUp, FadeOut, Keyframe } from 'react-native-reanimated'
import Svg, { Path } from 'react-native-svg'

import { haptics } from '@/lib/haptics'
import { enterFade } from '@/lib/motion'
import { coachCopy } from './coach-copy'
import type { ActiveTour } from './data-access/coach-store'
import { $activeTour, finishTour, nextStep } from './data-access/coach-store'
import type { Hole } from './util/coach-layout'
import { CARD_MARGIN, placeCard, spotlightPath } from './util/coach-layout'

// How much of the screen around the spotlight is covered: enough that the lit part leads, light enough that the
// screen is still recognisable around it.
const DIM_OPACITY = 0.8
const ARROW = 14
const STEP_FADE_MS = 220

// The ring settles onto the target once per tip. It does not loop: the alarm pulse is the app's only looping,
// attention-seeking animation (DESIGN.md §7).
const ringIn = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 1.08 }] },
  100: { opacity: 1, transform: [{ scale: 1 }], easing: Easing.out(Easing.cubic) },
}).duration(320)

/**
 * The coach marks' overlay (DESIGN.md §6.0.1), drawn once above every screen by the root layout. It dims the
 * screen around the tip's target, rings the target and shows the tip's card beside it.
 */
export function CoachFeatureOverlay() {
  const active = useStore($activeTour)
  if (!active) return null
  return <Overlay active={active} />
}

function Overlay({ active }: { active: ActiveTour }) {
  const { steps, index, viewport } = active
  const step = steps[index]
  const isLast = index === steps.length - 1
  // The overlay fills the root view; should the root not start at the window's corner, the holes (measured in
  // window coordinates) move by the difference.
  const [origin, setOrigin] = useState({ x: 0, y: 0 })
  const ref = useRef<HostInstance>(null)
  const hole = step ? { ...step.hole, x: step.hole.x - origin.x, y: step.hole.y - origin.y } : null

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      finishTour()
      return true
    })
    return () => subscription.remove()
  }, [])

  useEffect(() => {
    if (!step) return
    AccessibilityInfo.announceForAccessibility(
      `${coachCopy.stepOf(index + 1, steps.length)}. ${step.title}. ${step.body}`,
    )
  }, [step, index, steps.length])

  if (!step || !hole) return null

  return (
    <Animated.View
      accessibilityViewIsModal
      entering={enterFade()}
      exiting={FadeOut.duration(STEP_FADE_MS)}
      onLayout={() => {
        ref.current?.measureInWindow((x, y) => setOrigin({ x, y }))
      }}
      ref={ref}
      style={StyleSheet.absoluteFill}
    >
      {/* Keyed by tip: the old spotlight fades out while the next one fades in. */}
      <Animated.View
        entering={FadeIn.duration(STEP_FADE_MS)}
        exiting={FadeOut.duration(STEP_FADE_MS)}
        key={`dim-${index}`}
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
      >
        <Dim hole={hole} viewport={viewport} />
      </Animated.View>
      <Ring hole={hole} key={`ring-${index}`} />
      <Card
        hole={hole}
        index={index}
        isLast={isLast}
        key={`card-${index}`}
        step={step}
        total={steps.length}
        viewport={viewport}
      />
    </Animated.View>
  )
}

function Dim({ hole, viewport }: { hole: Hole; viewport: ActiveTour['viewport'] }) {
  const background = useThemeColor('background')
  return (
    <Svg height={viewport.height} width={viewport.width}>
      <Path d={spotlightPath(viewport, hole)} fill={background} fillOpacity={DIM_OPACITY} fillRule="evenodd" />
    </Svg>
  )
}

function Ring({ hole }: { hole: Hole }) {
  return (
    <Animated.View
      className="border-2 border-accent"
      entering={ringIn}
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: hole.x,
        top: hole.y,
        width: hole.width,
        height: hole.height,
        borderRadius: hole.radius,
      }}
    />
  )
}

type CardProps = {
  hole: Hole
  viewport: ActiveTour['viewport']
  step: ActiveTour['steps'][number]
  index: number
  total: number
  isLast: boolean
}

function Card({ hole, viewport, step, index, total, isLast }: CardProps) {
  const placement = placeCard(hole, viewport)
  const isBelow = placement.side === 'below'
  const rise = isBelow ? -10 : 10

  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      entering={(isBelow ? FadeInDown : FadeInUp)
        .duration(320)
        .delay(80)
        .easing(Easing.out(Easing.cubic))
        .withInitialValues({ opacity: 0, transform: [{ translateY: rise }] })}
      style={{
        position: 'absolute',
        left: CARD_MARGIN,
        right: CARD_MARGIN,
        ...(isBelow ? { top: placement.offset } : { bottom: placement.offset }),
      }}
    >
      {/* A square turned 45° behind the card's edge reads as an arrow pointing at the target. */}
      <View
        className="absolute bg-surface-secondary"
        style={{
          left: placement.arrowX - ARROW / 2,
          width: ARROW,
          height: ARROW,
          borderRadius: 2,
          transform: [{ rotate: '45deg' }],
          ...(isBelow ? { top: -ARROW / 2 + 1 } : { bottom: -ARROW / 2 + 1 }),
        }}
      />
      <View className="gap-2 rounded-3xl bg-surface-secondary px-5 pt-4 pb-3">
        <Typography className="text-accent" type="body-xs" weight="semibold">
          {coachCopy.stepOf(index + 1, total)}
        </Typography>
        <Typography accessibilityRole="header" type="h5" weight="semibold">
          {step.title}
        </Typography>
        <Typography color="muted" type="body-sm">
          {step.body}
        </Typography>
        <View className="flex-row items-center justify-between gap-2 pt-1">
          {isLast ? (
            <View />
          ) : (
            <Button className="-ml-3" onPress={finishTour} size="sm" variant="ghost">
              {coachCopy.skip}
            </Button>
          )}
          <Button
            onPress={() => {
              haptics.primary()
              nextStep()
            }}
            size="sm"
          >
            {isLast ? coachCopy.done : coachCopy.next}
          </Button>
        </View>
      </View>
    </Animated.View>
  )
}
