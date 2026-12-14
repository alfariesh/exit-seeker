// The widget is a picture drawn at a fixed size: text that does not fit is cut, not wrapped. Android's own
// shrink-to-fit proved unreliable inside the widget's rows (D-046), so the widget decides beforehand, from these
// estimates, how large an amount can be and whether a line has room for a detail. Widths are in dp at font scale 1.

// Zen Dots, measured on the Galaxy S23+: "$3,034" set at 32 is 149 wide.
const AMOUNT_WIDE_EM = 0.88
const AMOUNT_NARROW_EM = 0.34
// Inter, by kind of character, a little on the safe side: capitals and digits are wide (token symbols are mostly
// capitals), lower case is narrower, spaces and punctuation narrow. Semibold runs about 6 % wider.
const TEXT_EM = { wide: 0.7, lower: 0.5, narrow: 0.3 } as const
const SEMIBOLD = 1.06

const SMALLEST_AMOUNT = 12

function amountEm(text: string): number {
  let em = 0
  for (const character of text) em += character === ',' || character === '.' ? AMOUNT_NARROW_EM : AMOUNT_WIDE_EM
  return em
}

export function amountWidth(text: string, size: number): number {
  return amountEm(text) * size
}

/** The largest size up to `max` at which an amount fits in `available`. */
export function amountSize(text: string, max: number, available: number): number {
  const em = amountEm(text)
  if (em === 0) return max
  return Math.max(SMALLEST_AMOUNT, Math.min(max, Math.floor(available / em)))
}

export function textWidth(text: string, size: number, weight: 'regular' | 'semibold' = 'regular'): number {
  let em = 0
  for (const character of text) {
    if (/[a-z]/.test(character)) em += TEXT_EM.lower
    else if (/[\s.,:;'’()|!-]/.test(character)) em += TEXT_EM.narrow
    else em += TEXT_EM.wide
  }
  return em * size * (weight === 'semibold' ? SEMIBOLD : 1)
}
