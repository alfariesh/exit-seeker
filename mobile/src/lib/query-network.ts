import { focusManager, onlineManager } from '@tanstack/react-query'
import * as Network from 'expo-network'
import { useEffect, useSyncExternalStore } from 'react'
import { AppState, type AppStateStatus } from 'react-native'

// React Query does not know about React Native's network and app state; these wire them in
// (TanStack "React Native" guide). Offline queries pause instead of failing, and resume on reconnect.
export function setupOnlineManager() {
  onlineManager.setEventListener((setOnline) => {
    let initialized = false
    const subscription = Network.addNetworkStateListener((state) => {
      initialized = true
      setOnline(!!state.isConnected)
    })
    Network.getNetworkStateAsync()
      .then((state) => {
        if (!initialized) setOnline(!!state.isConnected)
      })
      .catch(() => {
        // Keep React Query's default (online) if the first read fails; the listener still updates it.
      })
    return () => subscription.remove()
  })
}

export function useAppFocusManager() {
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status: AppStateStatus) => {
      focusManager.setFocused(status === 'active')
    })
    return () => subscription.remove()
  }, [])
}

export function useIsOnline(): boolean {
  return useSyncExternalStore(onlineManager.subscribe.bind(onlineManager), () => onlineManager.isOnline())
}
