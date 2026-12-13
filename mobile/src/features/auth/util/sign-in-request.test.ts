import { describe, expect, it } from 'vitest'

import { ApiError } from '@/lib/api/api-error'
import { isExpiredNonce, signInFailure, toVerifyRequest } from './sign-in-request'

const ADDRESS = 'FzMbvozjoXVS6juZNzrtc5JLSvYu33muquSfGwRXWPwo'
const MESSAGE = 'exit-api.example.test wants you to sign in with your Solana account:\n' + ADDRESS
const SIGNATURE = Uint8Array.from({ length: 64 }, (_, i) => (i * 37 + 251) % 256)

describe('toVerifyRequest', () => {
  it('sends real wallet bytes as padded standard base64', () => {
    const body = toVerifyRequest(
      { address: ADDRESS, signedMessage: new TextEncoder().encode(MESSAGE), signature: SIGNATURE },
      'abc123abc123',
    )
    expect(body).toEqual({
      address: ADDRESS,
      signedMessage: Buffer.from(MESSAGE).toString('base64'),
      signature: Buffer.from(SIGNATURE).toString('base64'),
      nonce: 'abc123abc123',
    })
  })

  it('decodes the base64 text wallet-ui 4.4.2 hands over instead of bytes', () => {
    const asText = (bytes: Uint8Array) => new TextEncoder().encode(Buffer.from(bytes).toString('base64'))
    const body = toVerifyRequest(
      { address: ADDRESS, signedMessage: asText(new TextEncoder().encode(MESSAGE)), signature: asText(SIGNATURE) },
      'abc123abc123',
    )
    expect(body.signedMessage).toBe(Buffer.from(MESSAGE).toString('base64'))
    expect(body.signature).toBe(Buffer.from(SIGNATURE).toString('base64'))
  })

  it('leaves bytes that are neither unchanged, for the server to refuse', () => {
    const body = toVerifyRequest(
      { address: ADDRESS, signedMessage: new Uint8Array([0xff, 0x00]), signature: new Uint8Array([1, 2, 3]) },
      'abc123abc123',
    )
    expect(body.signature).toBe('AQID')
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
