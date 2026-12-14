import type { Grade } from '@/lib/api/contract'

// The widget is drawn by Android from a picture, outside the app's theme: it cannot read the CSS tokens and
// accepts only hex colours. These are the sRGB values of the tokens in `src/global.css` (DESIGN.md §2);
// `widget-palette.test.ts` converts the tokens again and fails if the two drift apart. The one file besides
// `global.css` where colour literals are allowed (D-046).
export const widgetPalette = {
  background: '#060e23',
  surfaceSecondary: '#16223b',
  surfaceTertiary: '#1f2c47',
  foreground: '#f2f5fb',
  muted: '#9fabc2',
  accent: '#b4f24e',
  accentForeground: '#152502',
  warning: '#ffa637',
  danger: '#fb594d',
  info: '#60d4fe',
  default: '#212d47',
  // HeroUI's `--eclipse`, the dark text on a solid danger chip (D-025).
  dangerForeground: '#18181b',
} as const

type Hex = `#${string}`

// A token at part opacity, as #RRGGBBAA.
function alpha(hex: Hex, opacity: number): Hex {
  const value = Math.round(opacity * 255)
    .toString(16)
    .padStart(2, '0')
  return `${hex}${value}`
}

/** A hairline of light on the widget's edge and the fill of its inner row: the foreground at low opacity. */
export const widgetTint = {
  edge: alpha(widgetPalette.foreground, 0.09),
  row: alpha(widgetPalette.foreground, 0.06),
}

// Grade chips as in `GradeChip` (DESIGN.md §2): soft fills carry the grade colour, "No exit" is solid.
export const widgetGradeChip: Record<Grade, { fill: Hex; text: Hex }> = {
  liquid: { fill: alpha(widgetPalette.accent, 0.16), text: widgetPalette.accent },
  thin: { fill: widgetPalette.default, text: widgetPalette.info },
  tight: { fill: alpha(widgetPalette.warning, 0.16), text: widgetPalette.warning },
  trapped: { fill: alpha(widgetPalette.danger, 0.18), text: widgetPalette.danger },
  no_exit: { fill: widgetPalette.danger, text: widgetPalette.dangerForeground },
  unpriced: { fill: widgetPalette.default, text: widgetPalette.muted },
}
