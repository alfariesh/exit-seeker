// Solana addresses (wallets and mints) are 32-byte public keys written in base58. Checked before any upstream
// call so a typo costs no CoinGecko credit (ARCHITECTURE.md §4.3).

const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
const ALPHABET_INDEX: ReadonlyMap<string, number> = new Map([...ALPHABET].map((char, index) => [char, index]))

/** Decodes base58 into bytes, or returns null when a character is outside the alphabet. */
export function decodeBase58(input: string): Uint8Array | null {
  const bytes: number[] = []
  for (const char of input) {
    const digit = ALPHABET_INDEX.get(char)
    if (digit === undefined) return null
    let carry = digit
    for (let i = 0; i < bytes.length; i++) {
      // Indexes stay inside the array: i < bytes.length.
      carry += (bytes[i] as number) * 58
      bytes[i] = carry & 0xff
      carry >>= 8
    }
    while (carry > 0) {
      bytes.push(carry & 0xff)
      carry >>= 8
    }
  }
  // Each leading '1' stands for one leading zero byte.
  for (const char of input) {
    if (char !== '1') break
    bytes.push(0)
  }
  return Uint8Array.from(bytes.reverse())
}

/** Encodes bytes as base58 (the inverse of decodeBase58). */
export function encodeBase58(bytes: Uint8Array): string {
  const digits: number[] = []
  for (const byte of bytes) {
    let carry = byte
    for (let i = 0; i < digits.length; i++) {
      // Indexes stay inside the array: i < digits.length.
      carry += (digits[i] as number) << 8
      digits[i] = carry % 58
      carry = Math.floor(carry / 58)
    }
    while (carry > 0) {
      digits.push(carry % 58)
      carry = Math.floor(carry / 58)
    }
  }
  let out = ''
  for (const byte of bytes) {
    if (byte !== 0) break
    out += '1'
  }
  for (let i = digits.length - 1; i >= 0; i--) out += ALPHABET[digits[i] as number]
  return out
}

/** True for a base58 string that decodes to exactly 32 bytes (32 to 44 characters). */
export function isSolanaAddress(input: string): boolean {
  if (input.length < 32 || input.length > 44) return false
  const bytes = decodeBase58(input)
  return bytes !== null && bytes.length === 32
}
