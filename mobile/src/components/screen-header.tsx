import { router } from 'expo-router'
import { useThemeColor } from 'heroui-native/hooks'
import { Typography } from 'heroui-native/text'
import type { ComponentRef, ReactNode, RefObject } from 'react'
import { Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { commonCopy } from '@/lib/copy'
import { GlassBar } from './glass-bar'
import { Icon } from './icon/icon'

/** The large title at the top of a tab screen. */
export function ScreenTitle({ title, trailing }: { title: string; trailing?: ReactNode }) {
  return (
    <View className="min-h-12 flex-row items-center justify-between gap-3">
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
    <View className="h-14 flex-row items-center gap-1 pr-4 pl-1">
      <Pressable
        accessibilityLabel={commonCopy.back}
        accessibilityRole="button"
        android_ripple={{ borderless: true, color: ripple, radius: 22 }}
        className="size-12 items-center justify-center"
        onPress={() => router.back()}
      >
        <Icon color={foreground} name="arrowLeft" size={24} />
      </Pressable>
      <View className="flex-1 flex-row items-center gap-3">{children}</View>
      {trailing}
    </View>
  )
}

/**
 * The top bar of a pushed screen floating over its content, which scrolls under it and blurs progressively toward
 * the top (D-038). The screen pads its content by the height reported through `onHeight`.
 */
export function FloatingHeader({
  blurTarget,
  onHeight,
  children,
}: {
  blurTarget: RefObject<ComponentRef<typeof View> | null>
  onHeight: (height: number) => void
  children: ReactNode
}) {
  const insets = useSafeAreaInsets()
  return (
    <GlassBar blurTarget={blurTarget} className="absolute inset-x-0 top-0" edge="top">
      <View onLayout={(event) => onHeight(event.nativeEvent.layout.height)} style={{ paddingTop: insets.top }}>
        {children}
      </View>
    </GlassBar>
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
