import { describe, expect, it } from 'vitest'

import { looksLikeSolanaAddress, shortAddress } from './solana-address'

describe('looksLikeSolanaAddress', () => {
  it('accepts base58 keys of 32 to 44 characters', () => {
    expect(looksLikeSolanaAddress('FzMbvozjoXVS6juZNzrtc5JLSvYu33muquSfGwRXWPwo')).toBe(true)
    expect(looksLikeSolanaAddress('So11111111111111111111111111111111111111112')).toBe(true)
    expect(looksLikeSolanaAddress('11111111111111111111111111111111')).toBe(true)
  })

  it('ignores surrounding whitespace from a paste', () => {
    expect(looksLikeSolanaAddress('  FzMbvozjoXVS6juZNzrtc5JLSvYu33muquSfGwRXWPwo\n')).toBe(true)
  })

  it('rejects characters outside the base58 alphabet', () => {
    expect(looksLikeSolanaAddress('0zMbvozjoXVS6juZNzrtc5JLSvYu33muquSfGwRXWPwo')).toBe(false)
    expect(looksLikeSolanaAddress('OzMbvozjoXVS6juZNzrtc5JLSvYu33muquSfGwRXWPwo')).toBe(false)
    expect(looksLikeSolanaAddress('lzMbvozjoXVS6juZNzrtc5JLSvYu33muquSfGwRXWPwo')).toBe(false)
    expect(looksLikeSolanaAddress('FzMbvozjoXVS6juZNzrtc5JLSvYu33muquSfGwRXW.sol')).toBe(false)
  })

  it('rejects wrong lengths and empty input', () => {
    expect(looksLikeSolanaAddress('')).toBe(false)
    expect(looksLikeSolanaAddress('FzMbvozjoXVS6juZ')).toBe(false)
    expect(looksLikeSolanaAddress('F'.repeat(45))).toBe(false)
  })
})

describe('shortAddress', () => {
  it('keeps both ends', () => {
    expect(shortAddress('FzMbvozjoXVS6juZNzrtc5JLSvYu33muquSfGwRXWPwo')).toBe('FzMb…WPwo')
    expect(shortAddress('FzMbvozjoXVS6juZNzrtc5JLSvYu33muquSfGwRXWPwo', 6)).toBe('FzMbvo…RXWPwo')
  })

  it('leaves short strings alone', () => {
    expect(shortAddress('abc')).toBe('abc')
  })
})
