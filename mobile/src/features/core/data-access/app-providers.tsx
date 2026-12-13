import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import type { AppIdentity } from '@wallet-ui/react-native-kit'
import { MobileWalletProvider } from '@wallet-ui/react-native-kit'
import type { HeroUINativeConfig } from 'heroui-native/provider'
import { HeroUINativeProvider } from 'heroui-native/provider'
import { View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import type { PropsWithChildren, ReactNode } from 'react'

import { ClusterProvider, useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { createClusterProps } from '@/features/cluster/data-access/create-cluster-props'
import { forceDarkTheme } from '@/features/shell/data-access/use-theme'
import { ShellUiThemeStatusBar } from '@/features/shell/ui/shell-ui-theme-status-bar'
import { apiUrl } from '@/lib/env'
import { queryClient, queryPersistOptions } from '@/lib/query-client'
import { setupOnlineManager, useAppFocusManager } from '@/lib/query-network'

// The wallet shows this during connect and sign-in. An https origin that serves /favicon.ico, the same origin the
// server puts in the sign-in message (D-030), so wallets can verify it (ARCHITECTURE.md §5). `icon` is relative
// to `uri`.
const identity: AppIdentity = { name: 'Exit', uri: apiUrl, icon: 'favicon.ico' }
const clusterConfig = createClusterProps()

// Layouts must survive 1.5x system font scaling (docs/DESIGN.md §10). Toasts sit at the top, away from the
// primary actions at the bottom of each screen, and a new toast replaces older ones beyond two.
const heroUiConfig: HeroUINativeConfig = {
  devInfo: { stylingPrinciples: false },
  textInputProps: { allowFontScaling: true, maxFontSizeMultiplier: 1.5 },
  textProps: { allowFontScaling: true, maxFontSizeMultiplier: 1.5 },
  toast: {
    defaultProps: { placement: 'top', variant: 'default' },
    maxVisibleToasts: 2,
  },
}

forceDarkTheme()
setupOnlineManager()

export function AppProviders({ children }: { children: ReactNode }) {
  useAppFocusManager()

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <HeroUINativeProvider config={heroUiConfig}>
        <PersistQueryClientProvider client={queryClient} persistOptions={queryPersistOptions}>
          <ClusterProvider store={clusterConfig.store}>
            <AppWalletProviders>{children}</AppWalletProviders>
          </ClusterProvider>
        </PersistQueryClientProvider>
      </HeroUINativeProvider>
    </GestureHandlerRootView>
  )
}

function AppWalletProviders({ children }: PropsWithChildren) {
  const { cluster } = useAppCluster()

  return (
    <MobileWalletProvider cluster={cluster} identity={identity}>
      <View className="flex-1 bg-background">
        {children}
        <ShellUiThemeStatusBar />
      </View>
    </MobileWalletProvider>
  )
}
