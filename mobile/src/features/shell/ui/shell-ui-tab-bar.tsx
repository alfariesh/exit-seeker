import type { Href } from 'expo-router'
import { router, usePathname } from 'expo-router'
import { useThemeColor } from 'heroui-native/hooks'
import { Typography } from 'heroui-native/text'
import type { ComponentRef, RefObject } from 'react'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { GLASS_FADE, GlassBar } from '@/components/glass-bar'
import type { IconName } from '@/components/icon/icon'
import { Icon } from '@/components/icon/icon'
import { shellCopy } from '../shell-copy'

/** Height of the bar above the system navigation area. Tab screens add `useTabBarSpace()` below their content. */
export const TAB_BAR_HEIGHT = 64

type TabKey = 'portfolio' | 'alarms' | 'settings'

const tabs: { key: TabKey; href: Href; path: string; icon: IconName; label: string }[] = [
  { key: 'portfolio', href: '/', path: '/', icon: 'portfolio', label: shellCopy.tabPortfolio },
  { key: 'alarms', href: '/alarms', path: '/alarms', icon: 'bell', label: shellCopy.tabAlarms },
  { key: 'settings', href: '/settings', path: '/settings', icon: 'settings', label: shellCopy.tabSettings },
]

/** Space a tab screen leaves at the bottom so its last content can scroll clear of the bar and its fading blur. */
export function useTabBarSpace(): number {
  return TAB_BAR_HEIGHT + useSafeAreaInsets().bottom + GLASS_FADE
}

/** Space a tab screen leaves at the top: the status bar and the blur fading out below it. */
export function useStatusBarSpace(): number {
  return useSafeAreaInsets().top + GLASS_FADE
}

// The bar stays on screen while a pushed screen fades in over the tabs; the path is then no longer a tab's, so
// the last tab stays marked instead of the mark blinking off.
function useActiveTab(): TabKey {
  const pathname = usePathname()
  const [lastTab, setLastTab] = useState<TabKey>('portfolio')
  const current = tabs.find((tab) => tab.path === pathname)?.key
  if (current && current !== lastTab) setLastTab(current)
  return current ?? lastTab
}

/**
 * A progressive blur behind the status bar, so scrolling content fades out under the clock instead of running
 * into it (D-038; it was a solid strip before).
 */
export function ShellUiStatusBarVeil({ blurTarget }: { blurTarget: RefObject<ComponentRef<typeof View> | null> }) {
  const insets = useSafeAreaInsets()
  return (
    <GlassBar blurTarget={blurTarget} className="absolute inset-x-0 top-0" edge="top">
      <View pointerEvents="none" style={{ height: insets.top }} />
    </GlassBar>
  )
}

export function ShellUiTabBar({ blurTarget }: { blurTarget: RefObject<ComponentRef<typeof View> | null> }) {
  const insets = useSafeAreaInsets()
  const active = useActiveTab()
  const [accent, muted, ripple] = useThemeColor(['accent', 'muted', 'surface-tertiary'])

  return (
    <GlassBar blurTarget={blurTarget} className="absolute inset-x-0 bottom-0" edge="bottom">
      <View
        accessibilityRole="tablist"
        className="flex-row"
        style={{ height: TAB_BAR_HEIGHT + insets.bottom, paddingBottom: insets.bottom }}
      >
        {tabs.map((tab) => {
          const isActive = tab.key === active
          return (
            <Pressable
              accessibilityLabel={tab.label}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              android_ripple={{ borderless: true, color: ripple, radius: 44 }}
              className="flex-1 items-center justify-center gap-1"
              key={tab.key}
              onPress={() => router.navigate(tab.href)}
            >
              <View className="h-8 w-16 items-center justify-center">
                <Animated.View
                  className="absolute inset-0 rounded-full bg-accent/15"
                  style={{
                    opacity: isActive ? 1 : 0,
                    transform: [{ scaleX: isActive ? 1 : 0.6 }],
                    transitionDuration: '220ms',
                    transitionProperty: ['opacity', 'transform'],
                    transitionTimingFunction: 'ease-out',
                  }}
                />
                <Icon color={isActive ? accent : muted} name={tab.icon} size={22} />
              </View>
              <Typography
                className={isActive ? 'text-accent' : 'text-muted'}
                type="body-xs"
                weight={isActive ? 'semibold' : 'medium'}
              >
                {tab.label}
              </Typography>
            </Pressable>
          )
        })}
      </View>
    </GlassBar>
  )
}
