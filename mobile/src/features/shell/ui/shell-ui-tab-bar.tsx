import type { Href } from 'expo-router'
import { router, usePathname } from 'expo-router'
import { useThemeColor } from 'heroui-native/hooks'
import { Typography } from 'heroui-native/text'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import type { GlassBarProps } from '@/components/glass-bar'
import { GLASS_FADE, GlassBar } from '@/components/glass-bar'
import type { IconName } from '@/components/icon/icon'
import { Icon } from '@/components/icon/icon'
import { CoachTarget } from '@/features/coach'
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

// Between the status bar and a tab screen's large title.
const TOP_GAP = 8

/** Space a tab screen leaves at the top: the status bar and a little air. The header over it is clear at rest. */
export function useStatusBarSpace(): number {
  return useSafeAreaInsets().top + TOP_GAP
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

export function ShellUiTabBar({ target }: { target: GlassBarProps['target'] }) {
  const insets = useSafeAreaInsets()
  const active = useActiveTab()
  const [onAccent, muted, ripple] = useThemeColor(['accent-foreground', 'muted', 'surface-tertiary'])

  return (
    <GlassBar className="absolute inset-x-0 bottom-0" edge="bottom" target={target}>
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
              {/* The tip about alarms rings the icon and its label, not the whole column down to the screen edge. */}
              <CoachTarget
                className="items-center gap-1 px-2"
                id={tab.key === 'alarms' ? 'tab.alarms' : undefined}
                radius={12}
              >
                <View className="h-8 w-16 items-center justify-center">
                  <Animated.View
                    className="absolute inset-0 rounded-full bg-accent"
                    style={{
                      opacity: isActive ? 1 : 0,
                      transform: [{ scaleX: isActive ? 1 : 0.6 }],
                      transitionDuration: '220ms',
                      transitionProperty: ['opacity', 'transform'],
                      transitionTimingFunction: 'ease-out',
                    }}
                  />
                  <Icon color={isActive ? onAccent : muted} name={tab.icon} size={22} />
                </View>
                <Typography
                  className={isActive ? 'text-accent' : 'text-muted'}
                  type="body-xs"
                  weight={isActive ? 'semibold' : 'medium'}
                >
                  {tab.label}
                </Typography>
              </CoachTarget>
            </Pressable>
          )
        })}
      </View>
    </GlassBar>
  )
}
