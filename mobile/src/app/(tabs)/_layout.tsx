import { Tabs } from 'expo-router/js-tabs'
import { View } from 'react-native'

import { GlassTarget, useGlassTarget } from '@/components/glass-bar'
import { ShellUiTabBar } from '@/features/shell'
import { useTheme } from '@/features/shell/data-access/use-theme'

// The tab bar is drawn here, over the navigator, instead of by it: the bar blurs what scrolls behind it, and
// the blur needs the screens as a sibling it can read (`GlassTarget`), not as its parent. Each tab screen
// draws its own header (`TabScreen`), because the header follows that screen's scrolling.
export default function TabsLayout() {
  const [glassTarget, setGlassTarget] = useGlassTarget()
  const { backgroundColor } = useTheme()

  return (
    <View className="flex-1 bg-background">
      <GlassTarget ref={setGlassTarget} style={{ flex: 1 }}>
        <Tabs
          screenOptions={{ animation: 'fade', headerShown: false, sceneStyle: { backgroundColor } }}
          tabBar={() => null}
        >
          <Tabs.Screen name="index" />
          <Tabs.Screen name="alarms" />
          <Tabs.Screen name="settings" />
        </Tabs>
      </GlassTarget>
      <ShellUiTabBar target={glassTarget} />
    </View>
  )
}
