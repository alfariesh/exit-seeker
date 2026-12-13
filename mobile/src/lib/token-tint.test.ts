import { describe, expect, it } from 'vitest'

import { tokenHue, tokenTint } from './token-tint'

describe('tokenTint', () => {
  it('gives the same colours for the same symbol, whatever the letter case', () => {
    expect(tokenTint('WIF')).toEqual(tokenTint('wif'))
  })

  it('keeps the hue inside the colour wheel', () => {
    for (const symbol of ['SOL', 'JUP', 'WIF', 'MOODENG', '$ghost', '', '日本']) {
      const hue = tokenHue(symbol)
      expect(hue).toBeGreaterThanOrEqual(0)
      expect(hue).toBeLessThan(360)
    }
  })

  it('separates common symbols', () => {
    const hues = new Set(['SOL', 'JUP', 'WIF', 'MOODENG', 'USDC', 'GHOST'].map(tokenHue))
    expect(hues.size).toBe(6)
  })

  it('returns hsl strings with a fixed lightness', () => {
    expect(tokenTint('SOL').fill).toMatch(/^hsl\(\d+, 30%, 20%\)$/)
    expect(tokenTint('SOL').text).toMatch(/^hsl\(\d+, 65%, 82%\)$/)
  })
})
