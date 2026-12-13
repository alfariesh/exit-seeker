import type { SampleWallet } from '../contract'
import { loadPortfolio } from './portfolio'

/**
 * Fills the 60-second portfolio cache of every sample wallet, so the one a judge taps a few seconds after the
 * Welcome screen asked for the list opens from cache. A fresh cache costs no credit, so repeated warm-ups are
 * cheap. Failures are logged and swallowed: the app then simply loads the portfolio itself.
 */
export async function warmSampleWallets(env: Env, wallets: readonly SampleWallet[]): Promise<void> {
  await Promise.all(
    wallets.map(async ({ address }) => {
      try {
        await loadPortfolio(env, address, false)
      } catch (err) {
        console.warn(
          JSON.stringify({
            msg: 'sample_warm_failed',
            address,
            message: err instanceof Error ? err.message : String(err),
          }),
        )
      }
    }),
  )
}
