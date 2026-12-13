import { Linking } from 'react-native'

// The intent every Mobile Wallet Adapter wallet handles (D-021: without one, connect fails with
// ERROR_WALLET_NOT_FOUND). Visible to us through the <queries> entry added by plugins/with-wallet-query.js.
const WALLET_ASSOCIATION_URL = 'solana-wallet:/v1/associate/local'

/** Whether a wallet app is installed. If Android cannot answer, assume yes and let connect report the truth. */
export async function hasWalletApp(): Promise<boolean> {
  try {
    return await Linking.canOpenURL(WALLET_ASSOCIATION_URL)
  } catch {
    return true
  }
}
