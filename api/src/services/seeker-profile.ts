// The Seeker part of a wallet's profile, refreshed at every sign-in (ARCHITECTURE.md §5 sign-in sequence, §9).
// Best effort: an RPC failure or a slow answer leaves the stored values as they were and never fails the sign-in.
import { DEFAULT_SLOT_LIMIT, SEEKER_CHECK_BUDGET_MS, SEEKER_SLOT_LIMIT } from '../config/constants'
import { claimSeekerMint, readSeekerClaims, releaseSeekerMint, writeSkrName } from '../db/wallets'
import { planSeekerClaim } from '../domain/seeker'
import { getHeldSeekerMints } from './sgt'
import { getPrimarySkrName } from './skr'

export type SeekerRefresh = { genesis: 'checked' | 'failed'; name: 'checked' | 'failed' }

/** Runs after the signature was verified, for that same address: the check never trusts another one. */
export async function refreshSeekerProfile(env: Env, address: string): Promise<SeekerRefresh> {
  const signal = AbortSignal.timeout(SEEKER_CHECK_BUDGET_MS)
  const [held, name] = await Promise.allSettled([
    getHeldSeekerMints(env, address, signal),
    getPrimarySkrName(env, address, signal),
  ])

  let stored = true
  try {
    if (held.status === 'fulfilled') {
      const { storedMint, claimedElsewhere } = await readSeekerClaims(env.DB, address, held.value)
      const plan = planSeekerClaim(storedMint, held.value, claimedElsewhere)
      if (plan.kind === 'claim') {
        await claimSeekerMint(env.DB, address, plan.mint, SEEKER_SLOT_LIMIT, DEFAULT_SLOT_LIMIT)
      } else if (plan.kind === 'release') {
        await releaseSeekerMint(env.DB, address, plan.mint, DEFAULT_SLOT_LIMIT)
      }
    }
    if (name.status === 'fulfilled') await writeSkrName(env.DB, address, name.value)
  } catch {
    stored = false
  }

  const result: SeekerRefresh = {
    genesis: held.status === 'fulfilled' && stored ? 'checked' : 'failed',
    name: name.status === 'fulfilled' && stored ? 'checked' : 'failed',
  }
  if (result.genesis === 'failed' || result.name === 'failed') {
    // No address in the log: which check failed is enough to see an RPC problem.
    console.warn(JSON.stringify({ msg: 'seeker_check_failed', ...result }))
  }
  return result
}
