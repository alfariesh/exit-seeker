import { $session, isSessionExpired } from './session'
import { setViewMode } from './view-mode'

/**
 * Leaves a sample or watched wallet. A wallet that is still signed in on this phone comes back as it was (its
 * session and its alarms were never dropped by looking at another wallet); otherwise the way out is Welcome.
 */
export function leaveReadOnlyWallet() {
  const session = $session.get()
  setViewMode(session && !isSessionExpired(session) ? { kind: 'owner', address: session.address } : null)
}
