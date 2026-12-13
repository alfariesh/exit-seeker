import { Redirect } from 'expo-router'

import { SettingsFeatureCluster } from '@/features/settings/settings-feature-cluster'

// Development builds only: switches the RPC cluster the wallet test bench talks to.
export default function Cluster() {
  if (!__DEV__) return <Redirect href="/" />
  return <SettingsFeatureCluster />
}
