// Reads just enough of a serialized Solana transaction (legacy or v0) to check who signed it (ARCHITECTURE.md §10):
// the exit proxy only forwards transactions that the session wallet has signed, so it is not an open relay.
// Wire format: shortvec signature count, 64-byte signatures, then the message — an optional version byte
// (0x80 | version), the 3-byte header, a shortvec key count and 32-byte account keys.
import { encodeBase58 } from './solana-address'

const SIGNATURE_BYTES = 64
const KEY_BYTES = 32

export type ParsedTransaction = {
  version: 'legacy' | 0
  signatures: Uint8Array[]
  numRequiredSignatures: number
  staticAccountKeys: string[]
}

/** Solana's compact-u16: 7 bits a byte, at most 3 bytes. Returns null past the end or on an overlong value. */
function readShortVec(bytes: Uint8Array, offset: number): { value: number; next: number } | null {
  let value = 0
  for (let i = 0; i < 3; i++) {
    const byte = bytes[offset + i]
    if (byte === undefined) return null
    value |= (byte & 0x7f) << (7 * i)
    if ((byte & 0x80) === 0) return { value, next: offset + i + 1 }
  }
  return null
}

export function parseTransaction(bytes: Uint8Array): ParsedTransaction | null {
  const count = readShortVec(bytes, 0)
  if (!count || count.value === 0) return null
  let offset = count.next
  const signatures: Uint8Array[] = []
  for (let i = 0; i < count.value; i++) {
    if (offset + SIGNATURE_BYTES > bytes.length) return null
    signatures.push(bytes.slice(offset, offset + SIGNATURE_BYTES))
    offset += SIGNATURE_BYTES
  }

  const first = bytes[offset]
  if (first === undefined) return null
  let version: 'legacy' | 0 = 'legacy'
  if (first & 0x80) {
    // Only v0 is accepted: quotes are asked for with the default maxSupportedTransactionVersion=0.
    if ((first & 0x7f) !== 0) return null
    version = 0
    offset += 1
  }
  const numRequiredSignatures = bytes[offset]
  if (numRequiredSignatures === undefined || offset + 3 > bytes.length) return null
  offset += 3

  const keyCount = readShortVec(bytes, offset)
  if (!keyCount) return null
  offset = keyCount.next
  if (offset + keyCount.value * KEY_BYTES > bytes.length) return null
  const staticAccountKeys: string[] = []
  for (let i = 0; i < keyCount.value; i++) {
    staticAccountKeys.push(encodeBase58(bytes.slice(offset, offset + KEY_BYTES)))
    offset += KEY_BYTES
  }

  if (signatures.length !== numRequiredSignatures || numRequiredSignatures > staticAccountKeys.length) return null
  return { version, signatures, numRequiredSignatures, staticAccountKeys }
}

function isZero(bytes: Uint8Array): boolean {
  return bytes.every((b) => b === 0)
}

/** True when `wallet` is a required signer of the transaction and its signature slot is filled. */
export function isSignedBy(tx: ParsedTransaction, wallet: string): boolean {
  const index = tx.staticAccountKeys.indexOf(wallet)
  if (index < 0 || index >= tx.numRequiredSignatures) return false
  const signature = tx.signatures[index]
  return signature !== undefined && !isZero(signature)
}

/**
 * The transaction id is the fee payer's signature (the first). It is unknown while that slot is empty, which
 * happens when the aggregator pays the fees and adds its signature itself.
 */
export function transactionId(tx: ParsedTransaction): string | null {
  const first = tx.signatures[0]
  return first && !isZero(first) ? encodeBase58(first) : null
}
