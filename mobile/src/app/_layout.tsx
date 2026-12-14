import '../global.css'

import { Stack } from 'expo-router/stack'

import { useAlarmNotifications } from '@/features/alarms'
import { useSessionGuard } from '@/features/auth'
import { CoachFeatureOverlay } from '@/features/coach'
import { AppProviders } from '@/features/core/data-access/app-providers'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { useWidgetSync } from '@/features/widget'
import { useViewMode } from '@/lib/view-mode'

export default function Layout() {
  return (
    <AppProviders>
      <RootStack />
    </AppProviders>
  )
}

// Which screens exist depends on whether a wallet is being shown (ARCHITECTURE.md §3.2–3.3): without one only
// Welcome and Sign in can open, with one everything else can. The router moves to the first allowed screen when
// the mode changes, so entering and leaving a wallet needs no navigation code. `redirectTo` names that screen:
// without it the router falls back to the first route by file name, which is the developer area.
function RootStack() {
  const mode = useViewMode()
  const { backgroundColor } = useTheme()
  useSessionGuard()
  useAlarmNotifications()
  useWidgetSync()
  const hasWallet = mode !== null

  return (
    <>
      <Stack screenOptions={{ animation: 'fade', contentStyle: { backgroundColor }, headerShown: false }}>
        <Stack.Protected guard={hasWallet} redirectTo="/welcome">
          <Stack.Screen name="(tabs)" />
          {/* Fades in while the token icon and grade chip travel from the row (lib/motion.ts). */}
          <Stack.Screen name="token/[mint]" options={{ animation: 'fade' }} />
          <Stack.Screen name="exit/[mint]" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen
            name="alarm/[eventId]"
            options={{ animation: 'slide_from_bottom', presentation: 'fullScreenModal' }}
          />
          <Stack.Screen name="about/licences" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="about/privacy" options={{ animation: 'slide_from_right' }} />
        </Stack.Protected>
        <Stack.Protected guard={!hasWallet} redirectTo="/">
          <Stack.Screen name="welcome" />
          <Stack.Screen name="sign-in" options={{ animation: 'slide_from_right' }} />
        </Stack.Protected>
        {/* The introduction again, from Settings; the first one shows in Welcome's place (app/welcome.tsx). */}
        <Stack.Screen name="intro" options={{ animation: 'slide_from_bottom' }} />
        {/* The developer area does not exist in a release build: a link to it lands on the first allowed screen. */}
        <Stack.Protected guard={__DEV__} redirectTo="/">
          <Stack.Screen name="dev" options={{ animation: 'slide_from_right' }} />
        </Stack.Protected>
      </Stack>
      {/* Coach marks draw over every screen, the tab bar included (DESIGN.md §6.0.1). */}
      <CoachFeatureOverlay />
    </>
  )
}
