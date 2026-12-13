// Why a wallet request (connect or sign-in) did not complete, from the error shapes recorded on the phone in
// D-021. `timeout` covers a wallet that never answered or a session that dropped before it did.
export type WalletConnectFailure = 'cancelled' | 'declined' | 'no_wallet' | 'timeout' | 'other'

function errorCode(error: unknown): string {
  if (error !== null && typeof error === 'object' && 'code' in error) return String(error.code)
  return ''
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (error !== null && typeof error === 'object' && 'message' in error) return String(error.message)
  return typeof error === 'string' ? error : ''
}

export function walletConnectFailure(error: unknown): WalletConnectFailure {
  const code = errorCode(error)
  const message = errorMessage(error)

  if (code === 'ERROR_WALLET_NOT_FOUND') return 'no_wallet'
  if (
    code === 'ERROR_ASSOCIATION_CANCELLED' ||
    // The native module puts this sentence in the code field itself.
    code === 'Session not established: Local association cancelled by user' ||
    message.includes('CancellationException') ||
    message.includes('Local association cancelled by user')
  ) {
    return 'cancelled'
  }
  if (
    code === '-1' ||
    code === 'ERROR_AUTHORIZATION_FAILED' ||
    message.includes('authorization request failed') ||
    // A declined sign request (D-021).
    message.includes('sign request declined')
  ) {
    return 'declined'
  }
  if (
    code === 'ERROR_SESSION_TIMEOUT' ||
    code === 'ERROR_SESSION_CLOSED' ||
    /timed? ?out/i.test(message) ||
    message.includes('TimeoutException')
  ) {
    return 'timeout'
  }
  return 'other'
}
