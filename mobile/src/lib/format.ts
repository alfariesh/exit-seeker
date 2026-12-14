// Display formatting (DESIGN.md §3, "Number formatting"). Screens never format values themselves
// (CLAUDE.md, "the backend computes, the app renders"). Every function turns a missing or non-finite value into
// an en dash, never `0`, `NaN` or `null`.

export const UNKNOWN = '–'

// U+2212, the typographic minus used in DESIGN.md ("−12.4 %").
const MINUS = '−'
// A no-break space keeps "12.4 %" on one line.
const NBSP = ' '

// From this many zeros after the decimal point a price switches to subscript-zero notation:
// 0.00004213 → $0.0₄4213, while 0.004213 stays $0.004213.
const SUBSCRIPT_FROM_ZEROS = 4
const SUBSCRIPT_DIGITS = '₀₁₂₃₄₅₆₇₈₉'

const COMPACT_FROM = 10_000
const COMPACT_UNITS = [
  { value: 1e12, suffix: 'T' },
  { value: 1e9, suffix: 'B' },
  { value: 1e6, suffix: 'M' },
  { value: 1e3, suffix: 'K' },
] as const

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const

type Maybe<T> = T | null | undefined

function isFiniteNumber(value: Maybe<number>): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

// "1234567.5" → "1,234,567.5". Done by hand so the phone (Hermes) and the tests (Node) give the same output.
function groupThousands(fixed: string): string {
  const [whole, fraction] = fixed.split('.')
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return fraction === undefined ? grouped : `${grouped}.${fraction}`
}

function trimTrailingZeros(fixed: string, minDecimals = 0): string {
  if (!fixed.includes('.')) return fixed
  const [whole, fraction] = fixed.split('.')
  let trimmed = fraction.replace(/0+$/, '')
  if (trimmed.length < minDecimals) trimmed = trimmed.padEnd(minDecimals, '0')
  return trimmed.length > 0 ? `${whole}.${trimmed}` : whole
}

// A positive number below 1, rounded to four significant digits, as a plain decimal string ("0.004213").
function smallDecimal(value: number): string {
  const exponent = Math.floor(Math.log10(value))
  const decimals = Math.min(100, Math.max(0, 3 - exponent))
  return value.toFixed(decimals)
}

function subscriptNumber(count: number): string {
  return String(count)
    .split('')
    .map((digit) => SUBSCRIPT_DIGITS[Number(digit)])
    .join('')
}

// "0.000004213" → "0.0₅4213" when there are enough leading zeros, otherwise unchanged.
function withSubscriptZeros(decimal: string): string {
  const match = /^0\.(0+)(\d+)$/.exec(decimal)
  if (!match || match[1].length < SUBSCRIPT_FROM_ZEROS) return decimal
  return `0.0${subscriptNumber(match[1].length)}${match[2]}`
}

function usdMagnitude(abs: number): string {
  if (abs >= 999.995) return groupThousands(abs.toFixed(0))
  if (abs >= 1 || abs === 0) return groupThousands(abs.toFixed(2))
  const decimal = trimTrailingZeros(smallDecimal(abs), 2)
  // Rounding to four significant digits can reach 1 (0.99996 → "1.000"): use the 1–999.99 rule then.
  if (Number(decimal) >= 1) return '1.00'
  return withSubscriptZeros(decimal)
}

/** US dollars: `$4,210` · `$84.20` · `$0.004213` · `$0.0₅4213`. */
export function formatUsd(value: Maybe<number>): string {
  if (!isFiniteNumber(value)) return UNKNOWN
  const sign = value < 0 && usdMagnitude(Math.abs(value)) !== '0.00' ? MINUS : ''
  return `${sign}$${usdMagnitude(Math.abs(value))}`
}

// Percentages arrive with two decimals. `toFixed(1)` alone shows 0.15 as "0.1" (the stored number sits just below
// 0.15), so the hundredths are settled as an integer first and then rounded half up to tenths.
function oneDecimal(value: number): string {
  const hundredths = Math.round(Math.abs(value) * 100)
  return (Math.round(hundredths / 10) / 10).toFixed(1)
}

/** A percent with one decimal. `signed` adds `+` or `−` (use it for changes): `+3.0 %`, `−12.4 %`. */
export function formatPercent(value: Maybe<number>, options: { signed?: boolean } = {}): string {
  if (!isFiniteNumber(value)) return UNKNOWN
  const magnitude = oneDecimal(value)
  let sign = ''
  if (magnitude !== '0.0') {
    if (value < 0) sign = MINUS
    else if (options.signed) sign = '+'
  }
  return `${sign}${magnitude}${NBSP}%`
}

/** A change in percent, always signed: `+3.0 %`, `−12.4 %`. */
export function formatChangePercent(value: Maybe<number>): string {
  return formatPercent(value, { signed: true })
}

/** The exit gap (0..100), one decimal, no sign, with its label: `27.6 % gap`. */
export function formatGap(gapPct: Maybe<number>): string {
  if (!isFiniteNumber(gapPct)) return UNKNOWN
  return `${oneDecimal(gapPct)}${NBSP}%${NBSP}gap`
}

function compactAmount(abs: number): string {
  for (let index = 0; index < COMPACT_UNITS.length; index++) {
    const unit = COMPACT_UNITS[index]
    if (abs < unit.value) continue
    const scaled = Number((abs / unit.value).toFixed(1))
    // 999,960 rounds to "1000.0K": show it in the next unit up instead.
    const bigger = COMPACT_UNITS[index - 1]
    if (scaled >= 1000 && bigger) return `${trimTrailingZeros((abs / bigger.value).toFixed(1))}${bigger.suffix}`
    return `${trimTrailingZeros(scaled.toFixed(1))}${unit.suffix}`
  }
  return groupThousands(trimTrailingZeros(abs.toFixed(2)))
}

function amountMagnitude(abs: number): string {
  if (abs >= COMPACT_FROM) return compactAmount(abs)
  if (abs >= 1 || abs === 0) return groupThousands(trimTrailingZeros(abs.toFixed(2)))
  return withSubscriptZeros(trimTrailingZeros(smallDecimal(abs)))
}

/**
 * A token amount from its full-precision decimal string: compact from 10,000 (`57.8M WIF`), two decimals at
 * most below that (`1,234.57 WIF`), four significant digits below 1 (`0.004213 WIF`).
 */
export function formatTokenAmount(balance: Maybe<string | number>, symbol?: string | null): string {
  if (balance === null || balance === undefined || balance === '') return UNKNOWN
  const value = typeof balance === 'number' ? balance : Number(balance)
  if (!Number.isFinite(value)) return UNKNOWN
  const sign = value < 0 ? MINUS : ''
  const text = `${sign}${amountMagnitude(Math.abs(value))}`
  return symbol ? `${text} ${symbol}` : text
}

function toTime(value: Maybe<string | number | Date>): number | undefined {
  if (value === null || value === undefined || value === '') return undefined
  const time = new Date(value).getTime()
  return Number.isNaN(time) ? undefined : time
}

/**
 * Relative under 24 hours (`just now`, `2 min ago`, `3 h ago`), the date after that (`12 Dec 2026`).
 * A time slightly in the future (phone clock behind the server) reads as `just now`.
 */
export function formatTimeAgo(value: Maybe<string | number | Date>, now: number): string {
  const time = toTime(value)
  if (time === undefined) return UNKNOWN
  const minutes = Math.floor((now - time) / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  const date = new Date(time)
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`
}

export function formatClockTime(value: string | number | null | undefined, locale?: string): string {
  if (value === null || value === undefined || value === '') return UNKNOWN
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return UNKNOWN
  return date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

/**
 * The time of a point on the price chart, in the phone's time zone: `14:05` on the 24 h chart, `12 Dec, 14:00` on
 * the 7 d chart. Fixed patterns, so the label does not change width with the locale.
 */
export function formatChartTime(value: Maybe<number>, range: '24h' | '7d'): string {
  if (!isFiniteNumber(value)) return UNKNOWN
  const date = new Date(value)
  const clock = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  return range === '24h' ? clock : `${date.getDate()} ${MONTHS[date.getMonth()]}, ${clock}`
}

export function formatText(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return UNKNOWN
  if (typeof value === 'number' && !Number.isFinite(value)) return UNKNOWN
  return String(value)
}

// Whole minutes since `updatedAt`; undefined when there is no time to compare.
export function minutesSince(updatedAt: number | undefined, now: number): number | undefined {
  if (!updatedAt) return undefined
  return Math.max(0, Math.floor((now - updatedAt) / 60_000))
}
