import { Redirect } from 'expo-router'

import { ToolsFeatureWalletActions } from '@/features/tools/tools-feature-wallet-actions'

// Development builds only: the template's connect / sign / send test bench (kept for Phase 3 wallet work).
export default function WalletActions() {
  if (!__DEV__) return <Redirect href="/" />
  return <ToolsFeatureWalletActions />
}
