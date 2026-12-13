import { address, getAddressEncoder } from '@solana/kit'
import { describe, expect, it } from 'vitest'

import { ApiError } from '@/lib/api/api-error'
import {
  isExpiredNonce,
  signInFailure,
  toVerifyRequest,
  toStandardBase64,
  toWalletAuthorization,
  type WalletAuthorizeResult,
} from './sign-in-request'

const ADDRESS = 'FzMbvozjoXVS6juZNzrtc5JLSvYu33muquSfGwRXWPwo'
const OTHER_ADDRESS = '11111111111111111111111111111111'
const MESSAGE = 'exit-api.example.test wants you to sign in with your Solana account:\n' + ADDRESS
const SIGNATURE = Uint8Array.from({ length: 64 }, (_, i) => (i * 37 + 251) % 256)

// The protocol carries addresses as base64 of the 32 public-key bytes.
const base64Of = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64')
const ADDRESS_BASE64 = base64Of(new Uint8Array(getAddressEncoder().encode(address(ADDRESS))))
const OTHER_BASE64 = base64Of(new Uint8Array(32))

function authorizeResult(): WalletAuthorizeResult {
  return {
    accounts: [
      { address: OTHER_BASE64, label: 'Second', chains: ['solana:mainnet'], features: [] },
      { address: ADDRESS_BASE64, label: 'Main', chains: ['solana:mainnet'], features: [] },
    ],
    auth_token: 'fresh-token',
    wallet_uri_base: 'https://wallet.example.test',
    sign_in_result: {
      address: ADDRESS_BASE64,
      // As Phantom sends it: no trailing padding.
      signed_message: Buffer.from(MESSAGE).toString('base64').replace(/=+$/, ''),
      signature: base64Of(SIGNATURE),
    },
  } as WalletAuthorizeResult
}

describe('toVerifyRequest', () => {
  it('sends padded base64 and turns the address into base58', () => {
    const result = authorizeResult().sign_in_result
    if (!result) throw new Error('fixture has a sign-in result')
    expect(toVerifyRequest(result, 'abc123abc123')).toEqual({
      address: ADDRESS,
      signedMessage: Buffer.from(MESSAGE).toString('base64'),
      signature: base64Of(SIGNATURE),
      nonce: 'abc123abc123',
    })
  })
})

describe('toStandardBase64', () => {
  it('restores the padding Phantom leaves off', () => {
    const padded = Buffer.from(MESSAGE).toString('base64')
    expect(padded.endsWith('=')).toBe(true)
    expect(toStandardBase64(padded.replace(/=+$/, ''))).toBe(padded)
  })

  it('maps URL-safe letters back and leaves standard base64 unchanged', () => {
    expect(toStandardBase64('-_8')).toBe('+/8=')
    expect(toStandardBase64(base64Of(SIGNATURE))).toBe(base64Of(SIGNATURE))
  })
})

describe('toWalletAuthorization', () => {
  it('keeps the new token and selects the account that signed', () => {
    const authorization = toWalletAuthorization(authorizeResult(), ADDRESS_BASE64)
    expect(authorization.authToken).toBe('fresh-token')
    expect(String(authorization.selectedAccount.address)).toBe(ADDRESS)
    expect(authorization.selectedAccount.label).toBe('Main')
    expect(authorization.accounts.map((account) => String(account.address))).toEqual([OTHER_ADDRESS, ADDRESS])
  })

  it('falls back to the first account when the signer is not listed', () => {
    const authorization = toWalletAuthorization(authorizeResult(), base64Of(new Uint8Array(32).fill(7)))
    expect(String(authorization.selectedAccount.address)).toBe(OTHER_ADDRESS)
  })

  it('refuses an authorization without accounts', () => {
    expect(() => toWalletAuthorization({ ...authorizeResult(), accounts: [] }, ADDRESS_BASE64)).toThrow()
  })
})

describe('signInFailure', () => {
  it('maps the server answers the screen explains', () => {
    expect(signInFailure(new ApiError('unauthorized', 'x', { status: 401, code: 'nonce_expired' }))).toBe('expired')
    expect(signInFailure(new ApiError('unauthorized', 'x', { status: 401, code: 'signature_invalid' }))).toBe(
      'rejected',
    )
    expect(signInFailure(new ApiError('network', 'offline'))).toBe('network')
    expect(signInFailure(new ApiError('rate_limited', 'slow down', { status: 429 }))).toBe('other')
  })

  it('maps wallet outcomes the same way as connect', () => {
    expect(signInFailure({ code: 'Session not established: Local association cancelled by user' })).toBe('cancelled')
    expect(signInFailure(new Error('sign request declined'))).toBe('declined')
    expect(signInFailure({ code: 'ERROR_WALLET_NOT_FOUND' })).toBe('no_wallet')
  })

  it('retries silently only for an expired nonce', () => {
    expect(isExpiredNonce(new ApiError('unauthorized', 'x', { status: 401, code: 'nonce_expired' }))).toBe(true)
    expect(isExpiredNonce(new ApiError('unauthorized', 'x', { status: 401, code: 'nonce_used' }))).toBe(false)
  })
})
