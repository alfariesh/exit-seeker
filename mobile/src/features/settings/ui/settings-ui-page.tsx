import { Typography } from 'heroui-native/text'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { GlassTarget, useGlassTarget } from '@/components/glass-bar'
import { BACK_HEADER_HEIGHT, BackHeader, FloatingHeader } from '@/components/screen-header'
import { useScrollY } from '@/lib/use-scroll-y'

/** A page pushed from Settings → About: a back bar floating over scrolling content (DESIGN.md §7, D-039). */
export function SettingsUiPage({ title, children }: { title: string; children: ReactNode }) {
  const insets = useSafeAreaInsets()
  const [glassTarget, setGlassTarget] = useGlassTarget()
  const { scrollY, onScroll } = useScrollY()
  const [headerHeight, setHeaderHeight] = useState(insets.top + BACK_HEADER_HEIGHT)

  return (
    <View className="flex-1 bg-background">
      <GlassTarget ref={setGlassTarget} style={{ flex: 1 }}>
        <Animated.ScrollView
          contentContainerClassName="gap-6 px-4"
          contentContainerStyle={{ paddingBottom: insets.bottom + 16, paddingTop: headerHeight + 8 }}
          onScroll={onScroll}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </Animated.ScrollView>
      </GlassTarget>
      <FloatingHeader onHeight={setHeaderHeight} scrollY={scrollY} target={glassTarget}>
        <BackHeader>
          <Typography accessibilityRole="header" className="flex-1" numberOfLines={1} weight="semibold">
            {title}
          </Typography>
        </BackHeader>
      </FloatingHeader>
    </View>
  )
}
