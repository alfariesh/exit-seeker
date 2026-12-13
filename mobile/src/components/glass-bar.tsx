import { BlurView } from 'expo-blur'
import { cn } from 'heroui-native/utils'
import type { ComponentRef, PropsWithChildren, RefObject } from 'react'
import { StyleSheet, View } from 'react-native'

export type GlassBarProps = PropsWithChildren<{
  /** The `BlurTargetView` whose content scrolls behind this bar. */
  blurTarget: RefObject<ComponentRef<typeof View> | null>
  /** Which edge of the screen the bar sits on; its hairline faces the content. */
  edge: 'top' | 'bottom'
  className?: string
}>

/**
 * Frosted glass for the bars that float over scrolling content (tab bar, sticky action bar). Used only there:
 * on a near-black page glass shows nothing unless content moves behind it. Android 12+ blurs for real; older
 * phones get the same bar as a plain translucent panel (`dimezisBlurViewSdk31Plus`).
 */
export function GlassBar({ blurTarget, edge, className, children }: GlassBarProps) {
  return (
    <View className={cn('overflow-hidden', className)}>
      <BlurView
        blurMethod="dimezisBlurViewSdk31Plus"
        blurReductionFactor={4}
        blurTarget={blurTarget}
        intensity={60}
        style={StyleSheet.absoluteFill}
        tint="dark"
      />
      {/* The page colour over the blur keeps text on the bar readable whatever scrolls underneath. */}
      <View className="absolute inset-0 bg-background/55" />
      <View className={cn('absolute inset-x-0 h-px bg-foreground/10', edge === 'bottom' ? 'top-0' : 'bottom-0')} />
      {children}
    </View>
  )
}
