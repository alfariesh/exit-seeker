import { getBase64Decoder, getBase64Encoder } from '@solana/kit'

import type { SiwsVerifyRequest } from '@/lib/api/contract'
import { isApiError } from '@/lib/api/api-error'
import type { WalletConnectFailure } from '@/features/wallet/util/wallet-connect-failure'
import { walletConnectFailure } from '@/features/wallet/util/wallet-connect-failure'

// What the wallet hands back from `signIn` (wallet-ui `SignInOutput`), reduced to what the server checks.
export interface WalletSignInResult {
  address: string
  signedMessage: Uint8Array
  signature: Uint8Array
}

const bytesToBase64 = getBase64Decoder()
const base64ToBytes = getBase64Encoder()
const SIGNATURE_LENGTH = 64
const STRICT_BASE64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/

/**
 * The wallet's real bytes. wallet-ui 4.4.2 (`convertSignInResult`) runs the protocol's base64 *strings* through
 * `TextEncoder`, so it hands over the UTF-8 of the base64 text instead of the decoded bytes (D-031). A 64-byte
 * signature means the bytes are already real; otherwise both fields are that base64 text and are decoded here.
 */
export function walletSignInBytes(result: WalletSignInResult): { signedMessage: Uint8Array; signature: Uint8Array } {
  if (result.signature.length === SIGNATURE_LENGTH) {
    return { signedMessage: result.signedMessage, signature: result.signature }
  }
  return { signedMessage: decodeBase64Text(result.signedMessage), signature: decodeBase64Text(result.signature) }
}

function decodeBase64Text(bytes: Uint8Array): Uint8Array {
  const text = new TextDecoder().decode(bytes)
  // Anything else is not the library quirk above; send it unchanged and let the server refuse it.
  return STRICT_BASE64.test(text) ? new Uint8Array(base64ToBytes.encode(text)) : bytes
}

/** The body of `POST /v1/auth/siws/verify`: the wallet's exact bytes as standard base64 (D-021, D-030). */
export function toVerifyRequest(result: WalletSignInResult, nonce: string): SiwsVerifyRequest {
  const { signedMessage, signature } = walletSignInBytes(result)
  return {
    address: result.address,
    signedMessage: bytesToBase64.decode(signedMessage),
    signature: bytesToBase64.decode(signature),
    nonce,
  }
}

export type SignInFailure = Exclude<WalletConnectFailure, 'other'> | 'expired' | 'rejected' | 'network' | 'other'

/** Why sign-in failed, from a wallet error or an API error, so the screen can pick its message. */
export function signInFailure(error: unknown): SignInFailure {
  if (isApiError(error)) {
    if (error.kind === 'network') return 'network'
    if (error.code === 'nonce_expired') return 'expired'
    if (error.kind === 'unauthorized' || error.kind === 'invalid_response') return 'rejected'
    return 'other'
  }
  return walletConnectFailure(error)
}

/** The one server answer worth a silent retry: the request sat in the wallet past the nonce's lifetime. */
export function isExpiredNonce(error: unknown): boolean {
  return isApiError(error) && error.code === 'nonce_expired'
}
