// Token symbols and names come from token creators, through CoinGecko, unchecked. A spam token can hide bidi
// controls in its name (U+202E turns "gnp.exe" around) or carry HTML entities ("&amp;"), so one token reads as
// another on screen. Every symbol, name and pool label is cleaned here before the app sees it (PROGRESS 5.3).

// Bidi embeddings, overrides and isolates; zero-width and joiner characters; the BOM; and C0/C1 controls.
// Matching control characters is the point of this pattern.
// eslint-disable-next-line no-control-regex
const HIDDEN = /[\u0000-\u001f\u007f-\u009f\u061c\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

function decodeEntities(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, body: string) => {
    if (body[0] !== '#') return NAMED[body.toLowerCase()] ?? match
    const code = body[1] === 'x' || body[1] === 'X' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10)
    if (!Number.isFinite(code) || code < 0x20 || code > 0x10ffff) return ''
    return String.fromCodePoint(code)
  })
}

/** The text as it should be shown, or null when nothing visible is left. Decoding runs first, so an encoded control
 * character is removed too. */
export function cleanTokenText(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null
  const cleaned = decodeEntities(value).replace(HIDDEN, '').replace(/\s+/g, ' ').trim()
  return cleaned === '' ? null : cleaned
}
