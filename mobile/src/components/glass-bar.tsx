import { requireNativeView } from 'expo'
import { useThemeColor } from 'heroui-native/hooks'
import type { ComponentRef, PropsWithChildren, Ref } from 'react'
import { useState } from 'react'
import type { ViewProps } from 'react-native'
import { findNodeHandle, processColor, StyleSheet, View } from 'react-native'
import type { SharedValue } from 'react-native-reanimated'
import Animated, { Extrapolation, interpolate, useAnimatedStyle } from 'react-native-reanimated'

// The blur is our own small Android module (`modules/exit-glass`, D-039): expo-blur cannot fade a blur and adds
// a noise layer that showed as a lighter panel with a hard edge.
type GlassTargetHandle = ComponentRef<typeof View>
type NativeGlassProps = ViewProps & {
  targetId: number | null
  edge: 'top' | 'bottom'
  tintColor?: number
  tintOpacity: number
}

const NativeGlass = requireNativeView<NativeGlassProps>('ExitGlass', 'ExitGlassView')
const NativeGlassTarget = requireNativeView<ViewProps & { ref?: Ref<GlassTargetHandle> }>(
  'ExitGlass',
  'ExitGlassTargetView',
)

/** How far (dp) the fading blur reaches past a bar into the content. */
export const GLASS_FADE = 28
// A bar that appears with scrolling is fully there after this many dp, so it never pops in.
const REVEAL_DISTANCE = 24
// Opacity of the page colour at the screen edge: enough for the bar's text over blurred content, no more.
const TINT_OPACITY = 0.82

/**
 * Wraps the content that glass bars blur. The bars sit beside it, never inside it. Keep what `useGlassTarget`
 * returns in step: `<GlassTarget ref={setTarget}>` and `<GlassBar target={target}>`.
 */
export const GlassTarget = NativeGlassTarget

/** State for the link between a `GlassTarget` and its bars; the setter is the target's `ref`. */
export function useGlassTarget() {
  return useState<GlassTargetHandle | null>(null)
}

export type GlassBarProps = PropsWithChildren<{
  /** The `GlassTarget` whose content scrolls behind this bar. */
  target: GlassTargetHandle | null
  /** Which edge of the screen the bar sits on; the blur is strongest there and fades toward the content. */
  edge: 'top' | 'bottom'
  /**
   * Scroll offset of the content. When given, the glass is absent at rest and fades in as the content starts
   * to move under the bar. Leave out for bars that always have content behind them.
   */
  reveal?: SharedValue<number>
  className?: string
  pointerEvents?: ViewProps['pointerEvents']
}>

/**
 * Progressive blur for whatever floats over scrolling content (tab bar, headers, the sticky action bar): content
 * passing behind it blurs more and more toward the screen edge, under a fading tint of the page colour, with no
 * visible edge. Android 12+ blurs for real; older phones get the tint alone, nearly solid.
 */
export function GlassBar({ target, edge, reveal, className, pointerEvents, children }: GlassBarProps) {
  const background = processColor(useThemeColor('background'))
  const revealStyle = useAnimatedStyle(() => ({
    opacity: reveal ? interpolate(reveal.value, [0, REVEAL_DISTANCE], [0, 1], Extrapolation.CLAMP) : 1,
  }))

  return (
    <View className={className} pointerEvents={pointerEvents}>
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, edge === 'top' ? { bottom: -GLASS_FADE } : { top: -GLASS_FADE }, revealStyle]}
      >
        <NativeGlass
          edge={edge}
          style={StyleSheet.absoluteFill}
          targetId={target ? (findNodeHandle(target) ?? null) : null}
          tintColor={typeof background === 'number' ? background : undefined}
          tintOpacity={TINT_OPACITY}
        />
      </Animated.View>
      {children}
    </View>
  )
}
