import { router } from 'expo-router'
import { useThemeColor } from 'heroui-native/hooks'
import { Typography } from 'heroui-native/text'
import type { ReactNode } from 'react'
import { Pressable, View } from 'react-native'

import { commonCopy } from '@/lib/copy'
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

/** A small caps-free label above a group of content ("Holdings", "Why", "Pools"). */
export function SectionLabel({ title, trailing }: { title: string; trailing?: ReactNode }) {
  return (
    <View className="flex-row items-baseline justify-between gap-3 px-1">
      <Typography accessibilityRole="header" type="body-sm" weight="semibold">
        {title}
      </Typography>
      {trailing}
    </View>
  )
}
