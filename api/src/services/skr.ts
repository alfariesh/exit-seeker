// `.skr` names (ARCHITECTURE.md §9) with Solana Mobile's package. Names live on mainnet, like everything we read.
import { getPrimarySkrDomain, normalizeSkrName, resolveSkrDomain } from '@solana-mobile/skr-domain'
import { address, isSolanaError } from '@solana/kit'

import { createKitRpc, SolanaRpcError } from './solana-rpc'

/**
 * The name the wallet picked as its primary `.skr` name, or null. Only the primary name is used: anyone can send
 * a name to any wallet, so a name the wallet did not pick must not label it (D-047).
 */
export async function getPrimarySkrName(env: Env, wallet: string, signal?: AbortSignal): Promise<string | null> {
  return getPrimarySkrDomain(createKitRpc(env), address(wallet), { abortSignal: signal })
}

export type SkrLookup =
  | { kind: 'found'; name: string; address: string }
  | { kind: 'invalid' }
  | { kind: 'not_found'; name: string }
  | { kind: 'unsupported'; name: string }
  | { kind: 'unavailable' }

/** Forward lookup for watch mode: `alice.skr` (or `alice`) to the wallet that owns it now. Never cached. */
export async function lookupSkrName(env: Env, input: string): Promise<SkrLookup> {
  let name: string
  try {
    name = `${normalizeSkrName(input)}.skr`
  } catch {
    return { kind: 'invalid' }
  }
  try {
    const domain = await resolveSkrDomain(createKitRpc(env), name)
    return domain ? { kind: 'found', name, address: domain.owner } : { kind: 'not_found', name }
  } catch (err) {
    if (err instanceof SolanaRpcError || isSolanaError(err)) return { kind: 'unavailable' }
    // The package throws a plain Error for a name wrapped as an NFT, which it does not read.
    return { kind: 'unsupported', name }
  }
}
