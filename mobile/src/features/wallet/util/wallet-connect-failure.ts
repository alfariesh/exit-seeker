// Why a wallet connection did not complete, from the error shapes recorded on the phone in D-021.
export type WalletConnectFailure = 'cancelled' | 'declined' | 'no_wallet' | 'other'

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
  if (code === '-1' || code === 'ERROR_AUTHORIZATION_FAILED' || message.includes('authorization request failed')) {
    return 'declined'
  }
  return 'other'
}
