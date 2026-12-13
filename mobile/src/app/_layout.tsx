import '../global.css'

import { Icon } from '@/components/icon/icon'
import { Tabs } from 'expo-router/js-tabs'
import { AppProviders } from '@/features/core/data-access/app-providers'
import { useTheme } from '@/features/shell/data-access/use-theme'

export default function Layout() {
  return (
    <AppProviders>
      <AppTabs />
    </AppProviders>
  )
}

function AppTabs() {
  const { backgroundColor, borderColor, mutedColor, tintColor } = useTheme()

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor },
        tabBarActiveTintColor: tintColor,
        tabBarHideOnKeyboard: true,
        tabBarInactiveTintColor: mutedColor,
        tabBarStyle: {
          backgroundColor,
          borderTopColor: borderColor,
        },
      }}
    >
      <Tabs.Screen
        name="(wallet)"
        options={{
          tabBarIcon: ({ color, size }) => <Icon color={color as string} name="wallet" size={size} />,
          title: 'Wallet',
        }}
      />
      <Tabs.Screen
        name="tools"
        options={{
          tabBarIcon: ({ color, size }) => <Icon color={color as string} name="tools" size={size} />,
          title: 'Tools',
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          tabBarIcon: ({ color, size }) => <Icon color={color as string} name="settings" size={size} />,
          title: 'Settings',
        }}
      />
      {/* Dev-only screens: reachable from Settings and by deep link, without a tab button. Not `href: null`:
          in Expo Router 58 that marks the tab hidden, and hidden tabs redirect away instead of opening. */}
      <Tabs.Screen name="dev" options={{ tabBarButton: () => null, tabBarItemStyle: { display: 'none' } }} />
    </Tabs>
  )
}
