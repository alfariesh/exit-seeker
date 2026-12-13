// Sign-In-With-Solana message rules (ARCHITECTURE.md §5). Pure: no I/O, no clock.
//
// The wallet signs a text message. Some wallets build it themselves from our payload; others (the Fake Wallet,
// D-021) let the protocol library build it and sign it as a plain message. Either way the server verifies the
// signature over the exact bytes it receives and reads the fields back out of that text — it never rebuilds the
// message and compares bytes, so a wallet's formatting cannot break sign-in while every field is still checked.

import type { SiwsPayload } from '../contract'
import { SIWS_CHAIN_ID, SIWS_NONCE_TTL_SECONDS, SIWS_STATEMENT, SIWS_VERSION } from '../config/constants'

/** The payload for a nonce. Everything is derived from the origin, the nonce and its expiry, so the server can
 * rebuild exactly what it issued from the `nonces` row alone. */
export function buildSiwsPayload(origin: string, nonce: string, expiresAtSec: number): SiwsPayload {
  return {
    domain: new URL(origin).host,
    uri: origin,
    statement: SIWS_STATEMENT,
    nonce,
    issuedAt: isoSeconds(expiresAtSec - SIWS_NONCE_TTL_SECONDS),
    expirationTime: isoSeconds(expiresAtSec),
    version: SIWS_VERSION,
    chainId: SIWS_CHAIN_ID,
  }
}

export type SiwsMessage = {
  domain: string
  address: string
  statement?: string
  uri?: string
  version?: string
  chainId?: string
  nonce?: string
  issuedAt?: string
  expirationTime?: string
  notBefore?: string
  requestId?: string
  resources?: string[]
}

// The grammar of @solana/wallet-standard-util's parseSignInMessageText, which the wallet adapter uses to build
// the message (ABNF of the Phantom SIWS spec): fields are optional but always in this order.
const MESSAGE = new RegExp(
  '^(?<domain>[^\\n]+?) wants you to sign in with your Solana account:\\n' +
    '(?<address>[^\\n]+)(?:\\n|$)' +
    '(?:\\n(?<statement>[\\S\\s]*?)(?:\\n|$))??' +
    '(?:\\nURI: (?<uri>[^\\n]+))?' +
    '(?:\\nVersion: (?<version>[^\\n]+))?' +
    '(?:\\nChain ID: (?<chainId>[^\\n]+))?' +
    '(?:\\nNonce: (?<nonce>[^\\n]+))?' +
    '(?:\\nIssued At: (?<issuedAt>[^\\n]+))?' +
    '(?:\\nExpiration Time: (?<expirationTime>[^\\n]+))?' +
    '(?:\\nNot Before: (?<notBefore>[^\\n]+))?' +
    '(?:\\nRequest ID: (?<requestId>[^\\n]+))?' +
    '(?:\\nResources:(?<resources>(?:\\n- [^\\n]+)*))?' +
    '\\n*$',
)

export function parseSiwsMessage(text: string): SiwsMessage | null {
  const groups = MESSAGE.exec(text)?.groups
  if (!groups?.domain || !groups.address) return null
  const message: SiwsMessage = { domain: groups.domain, address: groups.address }
  for (const key of [
    'statement',
    'uri',
    'version',
    'chainId',
    'nonce',
    'issuedAt',
    'expirationTime',
    'notBefore',
    'requestId',
  ] as const) {
    const value = groups[key]
    if (value !== undefined) message[key] = value
  }
  if (groups.resources !== undefined) message.resources = groups.resources.split('\n- ').slice(1)
  return message
}

/** The text a wallet signs for a payload and an account (same layout the wallet adapter produces). */
export function createSiwsMessageText(payload: SiwsPayload, address: string): string {
  return (
    `${payload.domain} wants you to sign in with your Solana account:\n${address}\n\n${payload.statement}\n\n` +
    [
      `URI: ${payload.uri}`,
      `Version: ${payload.version}`,
      `Chain ID: ${payload.chainId}`,
      `Nonce: ${payload.nonce}`,
      `Issued At: ${payload.issuedAt}`,
      `Expiration Time: ${payload.expirationTime}`,
    ].join('\n')
  )
}

export type SiwsCheck = 'ok' | 'address_mismatch' | 'message_mismatch'

/** Every field must be the one we issued; fields we never issue must be absent. */
export function checkSiwsMessage(message: SiwsMessage, expected: SiwsPayload, address: string): SiwsCheck {
  if (message.address !== address) return 'address_mismatch'
  const same =
    message.domain === expected.domain &&
    message.statement === expected.statement &&
    message.uri === expected.uri &&
    message.version === expected.version &&
    message.chainId === expected.chainId &&
    message.nonce === expected.nonce &&
    message.issuedAt === expected.issuedAt &&
    message.expirationTime === expected.expirationTime &&
    message.notBefore === undefined &&
    message.requestId === undefined &&
    message.resources === undefined
  return same ? 'ok' : 'message_mismatch'
}

function isoSeconds(seconds: number): string {
  return new Date(seconds * 1000).toISOString()
}
