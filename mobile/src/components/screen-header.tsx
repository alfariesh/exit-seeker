import { router } from 'expo-router'
import { useThemeColor } from 'heroui-native/hooks'
import { Typography } from 'heroui-native/text'
import type { ReactNode } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import type { SharedValue } from 'react-native-reanimated'
import Animated, { Extrapolation, interpolate, useAnimatedStyle } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { commonCopy } from '@/lib/copy'
import type { GlassBarProps } from './glass-bar'
import { GlassBar, GlassTarget, useGlassTarget } from './glass-bar'
import { Icon } from './icon/icon'

/** The large title at the top of a tab screen. */
export function ScreenTitle({ title, trailing }: { title: string; trailing?: ReactNode }) {
  return (
    <View className="min-h-12 flex-row flex-wrap items-center justify-between gap-3">
      <Typography accessibilityRole="header" className="text-3xl" weight="bold">
        {title}
      </Typography>
      {trailing}
    </View>
  )
}

/** The bar at the top of a pushed screen: a back button, then whatever identifies the screen. */
export function BackHeader({ children, trailing }: { children?: ReactNode; trailing?: ReactNode }) {
  const [foreground, ripple] = useThemeColor(['foreground', 'surface-tertiary'])
  return (
    <View className="min-h-14 flex-row items-center gap-1 pr-4 pl-1">
      <Pressable
        accessibilityLabel={commonCopy.back}
        accessibilityRole="button"
        android_ripple={{ borderless: true, color: ripple, radius: 22 }}
        className="size-12 items-center justify-center"
        // Opened by a link with the app closed (the widget's token row), there is nothing to go back to.
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      >
        <Icon color={foreground} name="arrowLeft" size={24} />
      </Pressable>
      <View className="flex-1 flex-row items-center gap-3">{children}</View>
      {trailing}
    </View>
  )
}

/**
 * The top bar of a pushed screen floating over its content. At rest it is only its children; once the content
 * scrolls under it the glass fades in and the content blurs progressively toward the top (D-039). The screen
 * pads its content by the height reported through `onHeight`.
 */
export function FloatingHeader({
  target,
  scrollY,
  onHeight,
  children,
}: {
  target: GlassBarProps['target']
  scrollY: SharedValue<number>
  onHeight: (height: number) => void
  children: ReactNode
}) {
  const insets = useSafeAreaInsets()
  return (
    <GlassBar className="absolute inset-x-0 top-0" edge="top" reveal={scrollY} target={target}>
      <View onLayout={(event) => onHeight(event.nativeEvent.layout.height)} style={{ paddingTop: insets.top }}>
        {children}
      </View>
    </GlassBar>
  )
}

// The large title is 48 dp tall: the small one comes in while the large one leaves under the status bar.
const SMALL_TITLE_FROM = 20
const SMALL_TITLE_TO = 44

/**
 * A tab screen: its scrolling content, and over it a header that is not there at rest. As the content scrolls,
 * the glass fades in behind the status bar and the screen's name appears small in place of the large title that
 * scrolled away (D-039). Touches pass through to the content.
 */
export function TabScreen({
  title,
  scrollY,
  children,
}: {
  title: string
  scrollY: SharedValue<number>
  children: ReactNode
}) {
  const insets = useSafeAreaInsets()
  const [target, setTarget] = useGlassTarget()
  const titleStyle = useAnimatedStyle(() => {
    const shown = interpolate(scrollY.value, [SMALL_TITLE_FROM, SMALL_TITLE_TO], [0, 1], Extrapolation.CLAMP)
    return { opacity: shown, transform: [{ translateY: (1 - shown) * 8 }] }
  })

  return (
    <View className="flex-1 bg-background">
      <GlassTarget ref={setTarget} style={StyleSheet.absoluteFill}>
        {children}
      </GlassTarget>
      <GlassBar className="absolute inset-x-0 top-0" edge="top" pointerEvents="none" reveal={scrollY} target={target}>
        {/* The large title is the screen's heading for screen readers; this one only repeats it. */}
        <Animated.View
          className="h-11 items-center justify-center px-4"
          importantForAccessibility="no-hide-descendants"
          style={[{ marginTop: insets.top }, titleStyle]}
        >
          <Typography numberOfLines={1} weight="semibold">
            {title}
          </Typography>
        </Animated.View>
      </GlassBar>
    </View>
  )
}

/** The height a `BackHeader` adds below the status bar, used until the floating header has measured itself. */
export const BACK_HEADER_HEIGHT = 56

/**
 * The label above a group of content ("HOLDINGS", "WHY", "POOLS"), in capitals and 4 dp above its card: put it
 * in a `gap-1` column with the card (D-038). The copy stays in sentence case; only the display is capitalised.
 */
export function SectionLabel({ title, trailing }: { title: string; trailing?: ReactNode }) {
  return (
    <View className="min-h-6 flex-row items-center justify-between gap-3 px-1">
      <Typography
        accessibilityRole="header"
        className="tracking-wider uppercase"
        color="muted"
        type="body-xs"
        weight="semibold"
      >
        {title}
      </Typography>
      {trailing}
    </View>
  )
}
