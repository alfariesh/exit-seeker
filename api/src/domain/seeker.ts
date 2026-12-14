// Seeker Genesis Token bonus (ARCHITECTURE.md §9, D-047). The token is one per Seeker phone, so its mint is the
// phone's identity: one mint gives one wallet the larger slot limit at a time. The wallet that holds it on chain
// at sign-in is its owner; a row that still names it for another wallet is out of date and gives it up.
import { DEFAULT_SLOT_LIMIT, SEEKER_SLOT_LIMIT } from '../config/constants'

export type SeekerClaimPlan =
  /** Holds no Genesis Token and claimed none: nothing to write. */
  | { kind: 'none' }
  /** Still holds the token it claimed before. */
  | { kind: 'keep'; mint: string }
  /** Claims `mint` for this wallet, taking it from any other wallet's out-of-date row. */
  | { kind: 'claim'; mint: string }
  /** Claimed a token before and holds none now: back to the normal limit. */
  | { kind: 'release'; mint: string }

/**
 * What the sign-in check should write, given the mint this wallet claimed before (`storedMint`), the Genesis
 * Token mints it holds now (`heldMints`, from the chain, in member order) and which of those another wallet's row
 * names (`claimedElsewhere`). A token nobody else names is preferred, so a wallet with two Seekers does not
 * displace the other phone's wallet when it does not have to.
 */
export function planSeekerClaim(
  storedMint: string | null,
  heldMints: readonly string[],
  claimedElsewhere: ReadonlySet<string>,
): SeekerClaimPlan {
  if (storedMint !== null && heldMints.includes(storedMint)) return { kind: 'keep', mint: storedMint }
  const free = heldMints.find((mint) => !claimedElsewhere.has(mint))
  const mint = free ?? heldMints[0]
  if (mint !== undefined) return { kind: 'claim', mint }
  return storedMint === null ? { kind: 'none' } : { kind: 'release', mint: storedMint }
}

export function slotLimitFor(isSeeker: boolean): number {
  return isSeeker ? SEEKER_SLOT_LIMIT : DEFAULT_SLOT_LIMIT
}
