// Lets the app ask Android whether any Mobile Wallet Adapter wallet is installed before it calls connect
// (ARCHITECTURE.md §5). Since Android 11 an app only sees other apps' intent handlers it declares in <queries>;
// without this entry `Linking.canOpenURL('solana-wallet:…')` is always false.
const { withAndroidManifest } = require('expo/config-plugins')

const WALLET_SCHEME = 'solana-wallet'

function hasWalletQuery(queries) {
  return (queries ?? []).some((query) =>
    (query.intent ?? []).some((intent) => (intent.data ?? []).some((d) => d.$?.['android:scheme'] === WALLET_SCHEME)),
  )
}

module.exports = function withWalletQuery(config) {
  return withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults.manifest
    if (!hasWalletQuery(manifest.queries)) {
      manifest.queries = [
        ...(manifest.queries ?? []),
        {
          intent: [
            {
              action: [{ $: { 'android:name': 'android.intent.action.VIEW' } }],
              data: [{ $: { 'android:scheme': WALLET_SCHEME } }],
            },
          ],
        },
      ]
    }
    return mod
  })
}
