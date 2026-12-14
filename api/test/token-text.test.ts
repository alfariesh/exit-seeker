import { describe, expect, it } from 'vitest'

import { cleanTokenText } from '../src/domain/token-text'

describe('cleanTokenText', () => {
  it('keeps ordinary symbols and names', () => {
    expect(cleanTokenText('BONK')).toBe('BONK')
    expect(cleanTokenText('dogwifhat')).toBe('dogwifhat')
    expect(cleanTokenText('猫 Coin')).toBe('猫 Coin')
  })

  it('removes bidi overrides and isolates that reorder what is shown', () => {
    expect(cleanTokenText('USD\u202eC')).toBe('USDC')
    expect(cleanTokenText('\u2066SOL\u2069')).toBe('SOL')
    expect(cleanTokenText('B\u200bONK\ufeff')).toBe('BONK')
  })

  it('decodes HTML entities, then removes any control they carried', () => {
    expect(cleanTokenText('Fish &amp; Chips')).toBe('Fish & Chips')
    expect(cleanTokenText('&lt;3 &#36;WIF &#x24;X')).toBe('<3 $WIF $X')
    expect(cleanTokenText('USD&#x202E;C')).toBe('USDC')
    expect(cleanTokenText('A&#1;B')).toBe('AB')
    expect(cleanTokenText('&unknown;')).toBe('&unknown;')
  })

  it('collapses whitespace and returns null when nothing visible is left', () => {
    expect(cleanTokenText('  Big \n  Token  ')).toBe('Big Token')
    expect(cleanTokenText('\u202e\u200b ')).toBeNull()
    expect(cleanTokenText('')).toBeNull()
    expect(cleanTokenText(null)).toBeNull()
    expect(cleanTokenText(undefined)).toBeNull()
  })
})
