import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import { widgetPalette } from './widget-palette'

// oklch → sRGB hex (Björn Ottosson's OKLab matrices), so the widget's hex values can be checked against the tokens.
function oklchToHex(lightness: number, chroma: number, hueDeg: number): string {
  const hue = (hueDeg * Math.PI) / 180
  const a = chroma * Math.cos(hue)
  const b = chroma * Math.sin(hue)
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3
  const linear = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
  const channels = linear.map((value) => {
    const clamped = Math.min(1, Math.max(0, value))
    const gamma = clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * clamped ** (1 / 2.4) - 0.055
    return Math.round(gamma * 255)
      .toString(16)
      .padStart(2, '0')
  })
  return `#${channels.join('')}`
}

const css = readFileSync(fileURLToPath(new URL('../../../global.css', import.meta.url)), 'utf8')

function token(name: string): string {
  const match = new RegExp(`--${name}: oklch\\(([\\d.]+) ([\\d.]+) ([\\d.]+)\\)`).exec(css)
  if (!match) throw new Error(`token --${name} not found in global.css`)
  return oklchToHex(Number(match[1]), Number(match[2]), Number(match[3]))
}

describe('widgetPalette', () => {
  it('matches the theme tokens in global.css', () => {
    expect(widgetPalette).toMatchObject({
      background: token('background'),
      surfaceSecondary: token('surface-secondary'),
      surfaceTertiary: token('surface-tertiary'),
      foreground: token('foreground'),
      muted: token('muted'),
      accent: token('accent'),
      accentForeground: token('accent-foreground'),
      warning: token('warning'),
      danger: token('danger'),
      info: token('info'),
      default: token('default'),
    })
  })
})
