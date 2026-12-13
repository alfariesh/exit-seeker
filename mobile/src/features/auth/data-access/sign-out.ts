import { clearSession } from '@/lib/session'
import { setViewMode } from '@/lib/view-mode'

/**
 * Leaves whatever wallet is on screen and returns to Welcome. The mode goes first, so the session guard does not
 * read the cleared session as an expired one. `disconnect` (wallet-ui) only forgets the cached authorization on
 * this phone; it does not open the wallet.
 */
export async function signOut(disconnect?: () => Promise<void>) {
  setViewMode(null)
  await clearSession()
  await disconnect?.().catch(() => undefined)
}
