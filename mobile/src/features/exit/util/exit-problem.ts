import { walletConnectFailure } from '@/features/wallet/util/wallet-connect-failure'
import { isApiError } from '@/lib/api/api-error'
import type { ExitFailure } from '@/lib/api/contract'

// Every way an exit can stop, from the API's codes (D-036) and the wallet's error shapes (D-021), so the screen
// picks its words from one table. Each one says whether anything could have been sold.
export type ExitProblem =
  | 'nothing_held'
  | 'too_much'
  | 'insufficient_sol'
  | 'amount_too_small'
  | 'no_route'
  | 'same_asset'
  | 'busy'
  | 'network'
  | 'signed_out'
  | 'wallet_cancelled'
  | 'wallet_declined'
  | 'wallet_timeout'
  | 'no_wallet'
  | 'wrong_account'
  | 'quote_expired'
  | 'not_landed'
  | 'price_moved'
  | 'swap_failed'
  | 'unknown_outcome'
  /** Development rehearsal only: the wallet signed the memo transaction; it was not sent. */
  | 'rehearsal_signed'
  | 'other'

const BY_CODE: Record<string, ExitProblem> = {
  same_asset: 'same_asset',
  insufficient_sol: 'insufficient_sol',
  amount_too_small: 'amount_too_small',
  no_route: 'no_route',
  upstream_busy: 'busy',
  rate_limited: 'busy',
  not_signed_by_wallet: 'wrong_account',
  quote_expired: 'quote_expired',
  invalid_transaction: 'swap_failed',
  not_landed: 'not_landed',
  swap_rejected: 'swap_failed',
  price_moved: 'price_moved',
  swap_failed: 'swap_failed',
}

/** Why asking for a quote or sending a signed exit failed. */
export function apiProblem(error: unknown): ExitProblem {
  if (!isApiError(error)) return 'other'
  if (error.code === 'insufficient_balance') {
    // The same code covers an empty wallet and too large an amount; only the first is "nothing to sell".
    return /nothing to sell|holds none/i.test(error.message) ? 'nothing_held' : 'too_much'
  }
  if (error.code && BY_CODE[error.code]) return BY_CODE[error.code] ?? 'other'
  if (error.kind === 'network') return 'network'
  if (error.status === 401) return 'signed_out'
  if (error.kind === 'rate_limited') return 'busy'
  return 'other'
}

/**
 * After the wallet signed: the submit request failed in a way that does not say whether the sale went out — the
 * connection dropped, the answer was unreadable, or the server failed without a reason it could name. The
 * signature is then looked up on chain; "it did not go through" would be a guess.
 */
export function submitOutcomeUnknown(error: unknown): boolean {
  if (!isApiError(error)) return false
  if (error.kind === 'network' || error.kind === 'invalid_response') return true
  return apiProblem(error) === 'other' && error.status !== undefined && error.status >= 500
}

/** Why the wallet did not hand back a signed transaction. Nothing was sent in any of these cases. */
export function walletProblem(error: unknown): ExitProblem {
  switch (walletConnectFailure(error)) {
    case 'cancelled':
      return 'wallet_cancelled'
    case 'declined':
      return 'wallet_declined'
    case 'timeout':
      return 'wallet_timeout'
    case 'no_wallet':
      return 'no_wallet'
    default:
      return 'other'
  }
}

/** A failed execution reported by the backend (`status: failed`). */
export function failureProblem(failure: ExitFailure | null): ExitProblem {
  return (failure && BY_CODE[failure.code]) ?? 'swap_failed'
}

/** A problem that ends the flow on its own result screen rather than as a note above the quote. */
export function isFinalQuoteProblem(problem: ExitProblem): boolean {
  return problem === 'nothing_held'
}

/**
 * Whether asking for the same quote again can help. Not for `same_asset`: the token already is the chosen output,
 * so the note stays in the form, where the output tabs fix it (D-055).
 */
export function canRetryQuote(problem: ExitProblem): boolean {
  return problem !== 'same_asset'
}
