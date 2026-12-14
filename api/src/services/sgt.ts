// Seeker Genesis Token lookup (ARCHITECTURE.md §9) with Solana Mobile's package, which decides from the mint's
// own Token-2022 extensions (group member and metadata pointer both the SGT group) and skips emptied accounts.
import { getSeekerGenesisTokens } from '@solana-mobile/skr-genesis-token'
import { address } from '@solana/kit'

import { createKitRpc } from './solana-rpc'

/** The Genesis Token mints `owner` holds now, in member order. Throws when the RPC fails: never "none". */
export async function getHeldSeekerMints(env: Env, owner: string, signal?: AbortSignal): Promise<string[]> {
  const tokens = await getSeekerGenesisTokens(createKitRpc(env), address(owner), { abortSignal: signal })
  return tokens.map((token) => token.mint)
}
