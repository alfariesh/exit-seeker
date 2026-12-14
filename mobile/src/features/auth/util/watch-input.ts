import { isApiError } from '@/lib/api/api-error'
import { cleanSkrName, looksLikeSkrName } from '@/lib/skr-name'
import { looksLikeSolanaAddress } from '@/lib/solana-address'

export type WatchInput = { kind: 'address'; address: string } | { kind: 'name'; name: string } | { kind: 'invalid' }

/** What the watch field holds: a wallet address, a `.skr` name to look up, or neither. */
export function parseWatchInput(text: string): WatchInput {
  if (looksLikeSolanaAddress(text)) return { kind: 'address', address: text.trim() }
  if (looksLikeSkrName(text)) return { kind: 'name', name: cleanSkrName(text) }
  return { kind: 'invalid' }
}

export type NameLookupProblem = 'not_found' | 'unsupported' | 'offline' | 'unavailable'

/** Why a `.skr` lookup failed, from the backend's error code (DATA.md §6, `GET /names/:name`). */
export function nameLookupProblem(error: unknown): NameLookupProblem {
  if (!isApiError(error)) return 'unavailable'
  if (error.kind === 'network') return 'offline'
  if (error.code === 'name_not_found') return 'not_found'
  if (error.code === 'invalid_name' || error.code === 'name_unsupported') return 'unsupported'
  return 'unavailable'
}
