import { describe, expect, it } from 'vitest'

import { decodeBase64, encodeBase64 } from '../src/domain/base64'
import { buildSiwsPayload, checkSiwsMessage, createSiwsMessageText, parseSiwsMessage } from '../src/domain/siws'
import { decodeBase58, encodeBase58 } from '../src/domain/solana-address'

const ORIGIN = 'https://exit-api.alfarieshsalman.workers.dev'
const ADDRESS = 'FzMbvozjoXVS6juZNzrtc5JLSvYu33muquSfGwRXWPwo'
const payload = buildSiwsPayload(ORIGIN, '0123456789abcdef0123456789abcdef', 1_800_000_600)

describe('SIWS payload and message', () => {
  it('derives every field from the origin, nonce and expiry', () => {
    expect(payload).toEqual({
      domain: 'exit-api.alfarieshsalman.workers.dev',
      uri: ORIGIN,
      statement: 'Sign in to Exit. This proves you own this wallet. It does not send a transaction.',
      nonce: '0123456789abcdef0123456789abcdef',
      issuedAt: '2027-01-15T08:00:00.000Z',
      expirationTime: '2027-01-15T08:10:00.000Z',
      version: '1',
      chainId: 'solana:mainnet',
    })
  })

  it('writes the text the wallet adapter writes (wallet-standard layout)', () => {
    expect(createSiwsMessageText(payload, ADDRESS)).toBe(
      'exit-api.alfarieshsalman.workers.dev wants you to sign in with your Solana account:\n' +
        `${ADDRESS}\n\n` +
        'Sign in to Exit. This proves you own this wallet. It does not send a transaction.\n\n' +
        `URI: ${ORIGIN}\nVersion: 1\nChain ID: solana:mainnet\nNonce: 0123456789abcdef0123456789abcdef\n` +
        'Issued At: 2027-01-15T08:00:00.000Z\nExpiration Time: 2027-01-15T08:10:00.000Z',
    )
  })

  it('reads its own text back and accepts it', () => {
    const message = parseSiwsMessage(createSiwsMessageText(payload, ADDRESS))
    expect(message).not.toBeNull()
    if (message) expect(checkSiwsMessage(message, payload, ADDRESS)).toBe('ok')
  })

  it('accepts a trailing newline some wallets add', () => {
    const message = parseSiwsMessage(`${createSiwsMessageText(payload, ADDRESS)}\n`)
    expect(message && checkSiwsMessage(message, payload, ADDRESS)).toBe('ok')
  })

  it('refuses fields we never issue and missing fields', () => {
    const extra = parseSiwsMessage(`${createSiwsMessageText(payload, ADDRESS)}\nRequest ID: 7`)
    expect(extra && checkSiwsMessage(extra, payload, ADDRESS)).toBe('message_mismatch')

    const noChain = createSiwsMessageText(payload, ADDRESS).replace('\nChain ID: solana:mainnet', '')
    const parsed = parseSiwsMessage(noChain)
    expect(parsed && checkSiwsMessage(parsed, payload, ADDRESS)).toBe('message_mismatch')
  })

  it('refuses another account and unreadable text', () => {
    const message = parseSiwsMessage(createSiwsMessageText(payload, ADDRESS))
    expect(message && checkSiwsMessage(message, payload, '87rRdssFiTJKY4MGARa4G5vQ31hmR7MxSmhzeaJ5AAxJ')).toBe(
      'address_mismatch',
    )
    expect(parseSiwsMessage('Hello Solana!')).toBeNull()
  })
})

describe('encodings', () => {
  it('base58 round-trips addresses, including leading zero bytes', () => {
    for (const address of [
      ADDRESS,
      '11111111111111111111111111111111',
      'So11111111111111111111111111111111111111112',
    ]) {
      const bytes = decodeBase58(address)
      expect(bytes && encodeBase58(bytes)).toBe(address)
    }
  })

  it('base64 is strict', () => {
    const bytes = Uint8Array.from([0, 1, 2, 250, 255])
    expect(decodeBase64(encodeBase64(bytes))).toEqual(bytes)
    for (const bad of ['***', 'AAA', 'AA=A', 'AA==\n', 'AA-_']) expect(decodeBase64(bad)).toBeNull()
  })
})
