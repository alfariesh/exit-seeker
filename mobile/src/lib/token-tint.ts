// Token icons without an image get a quiet colour of their own, picked from the symbol, so a list of letter
// icons is still easy to scan. These are the only colours not taken from the theme tokens (DESIGN.md §5): the
// hue varies per token, lightness and saturation are fixed so every pair keeps the same contrast (about 9:1).
const FILL = { saturation: 30, lightness: 20 }
const TEXT = { saturation: 65, lightness: 82 }

export type TokenTint = { fill: string; text: string }

export function tokenHue(symbol: string): number {
  let hash = 7
  for (let index = 0; index < symbol.length; index += 1) {
    hash = (hash * 31 + symbol.charCodeAt(index)) % 360
  }
  return hash
}

export function tokenTint(symbol: string): TokenTint {
  const hue = tokenHue(symbol.toUpperCase())
  return {
    fill: `hsl(${hue}, ${FILL.saturation}%, ${FILL.lightness}%)`,
    text: `hsl(${hue}, ${TEXT.saturation}%, ${TEXT.lightness}%)`,
  }
}
