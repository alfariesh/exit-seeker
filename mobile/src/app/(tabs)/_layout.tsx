import { BlurTargetView } from 'expo-blur'
import { Tabs } from 'expo-router/js-tabs'
import type { ComponentRef } from 'react'
import { useRef } from 'react'
import { View } from 'react-native'

import { ShellUiStatusBarVeil, ShellUiTabBar } from '@/features/shell'
import { useTheme } from '@/features/shell/data-access/use-theme'

// The tab bar is drawn here, over the navigator, instead of by it: the bar blurs what scrolls behind it, and
// the blur needs the screens as a sibling it can read (`BlurTargetView`), not as its parent.
export default function TabsLayout() {
  const blurTarget = useRef<ComponentRef<typeof View> | null>(null)
  const { backgroundColor } = useTheme()

  return (
    <View className="flex-1 bg-background">
      <BlurTargetView ref={blurTarget} style={{ flex: 1 }}>
        <Tabs
          screenOptions={{ animation: 'fade', headerShown: false, sceneStyle: { backgroundColor } }}
          tabBar={() => null}
        >
          <Tabs.Screen name="index" />
          <Tabs.Screen name="alarms" />
          <Tabs.Screen name="settings" />
        </Tabs>
      </BlurTargetView>
      <ShellUiStatusBarVeil blurTarget={blurTarget} />
      <ShellUiTabBar blurTarget={blurTarget} />
    </View>
  )
}
