import { getAddressDecoder, getBase64Encoder } from '@solana/kit'
import type { useMobileWallet, WalletAuthorization } from '@wallet-ui/react-native-kit'

import type { SiwsVerifyRequest } from '@/lib/api/contract'
import { isApiError } from '@/lib/api/api-error'
import type { WalletConnectFailure } from '@/features/wallet/util/wallet-connect-failure'
import { walletConnectFailure } from '@/features/wallet/util/wallet-connect-failure'

// The protocol shapes behind wallet-ui's `connectAnd`, taken from its own types so they stay in step with it.
type AuthorizeApi = Parameters<Parameters<ReturnType<typeof useMobileWallet>['connectAnd']>[0]>[0]
export type WalletAuthorizeResult = Awaited<ReturnType<AuthorizeApi['authorize']>>
export type WalletSignInResult = NonNullable<WalletAuthorizeResult['sign_in_result']>

/** Thrown when the wallet answers an authorization without signing the message it was given. */
export const NO_SIGN_IN_RESULT = 'The wallet did not return a signed sign-in message.'

const base64ToBytes = getBase64Encoder()
const bytesToAddress = getAddressDecoder()

function addressFromBase64(encoded: string) {
  return bytesToAddress.decode(base64ToBytes.encode(toStandardBase64(encoded)))
}

/**
 * Padded standard base64, which the API requires. Phantom sends the signed message without the trailing `=`
 * padding (D-035), so padding is restored here, and URL-safe letters are mapped back in case a wallet uses them.
 */
export function toStandardBase64(value: string): string {
  const standard = value.replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '')
  return standard.padEnd(Math.ceil(standard.length / 4) * 4, '=')
}

/**
 * The body of `POST /v1/auth/siws/verify` (D-021, D-030): the protocol carries the signed message and the signature
 * as base64, which only needs its padding made standard; the address turns into base58.
 */
export function toVerifyRequest(result: WalletSignInResult, nonce: string): SiwsVerifyRequest {
  return {
    address: addressFromBase64(result.address),
    signedMessage: toStandardBase64(result.signed_message),
    signature: toStandardBase64(result.signature),
    nonce,
  }
}

/**
 * The fresh authorization a sign-in returns, in the shape wallet-ui keeps in its store, so later wallet requests
 * reuse the new token and the account that signed (D-035).
 */
export function toWalletAuthorization(result: WalletAuthorizeResult, signedAddressBase64: string): WalletAuthorization {
  const accounts = result.accounts.map((account) => ({
    address: addressFromBase64(account.address),
    addressBase64: account.address,
    icon: account.icon,
    label: account.label,
  }))
  const selectedAccount = accounts.find((account) => account.addressBase64 === signedAddressBase64) ?? accounts[0]
  if (!selectedAccount) throw new Error('The wallet authorized no account.')
  return { accounts, authToken: result.auth_token, selectedAccount }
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
