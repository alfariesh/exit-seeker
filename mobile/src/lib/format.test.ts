import { describe, expect, it } from 'vitest'

import {
  formatChangePercent,
  formatChartTime,
  formatClockTime,
  formatGap,
  formatPercent,
  formatText,
  formatTimeAgo,
  formatTokenAmount,
  formatUsd,
  minutesSince,
  UNKNOWN,
} from './format'

// The same characters format.ts uses: typographic minus and no-break space.
const M = '−'
const S = ' '

const unknownNumbers = [null, undefined, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]

// One describe block per row of the DESIGN.md §3 "Number formatting" table.
describe('USD ≥ 1,000: no decimals', () => {
  it.each([
    [4210, '$4,210'],
    [1000, '$1,000'],
    [1_488_606.49, '$1,488,606'],
    [999.995, '$1,000'],
    [273_400.5, '$273,401'],
  ])('%s → %s', (value, expected) => {
    expect(formatUsd(value)).toBe(expected)
  })
})

describe('USD 1 – 999.99: two decimals', () => {
  it.each([
    [84.2, '$84.20'],
    [1, '$1.00'],
    [999.99, '$999.99'],
    [12.345, '$12.35'],
    [0, '$0.00'],
  ])('%s → %s', (value, expected) => {
    expect(formatUsd(value)).toBe(expected)
  })
})

describe('USD < 1: up to 4 significant digits', () => {
  it.each([
    [0.004213, '$0.004213'],
    [0.0042134, '$0.004213'],
    [0.5, '$0.50'],
    [0.12345, '$0.1235'],
    [0.0004, '$0.0004'],
    [0.99996, '$1.00'],
  ])('%s → %s', (value, expected) => {
    expect(formatUsd(value)).toBe(expected)
  })
})

describe('Tiny prices: subscript-zero notation', () => {
  it.each([
    [0.000004213, '$0.0₅4213'],
    [0.00004213, '$0.0₄4213'],
    [0.000000000012345, '$0.0₁₀1235'],
  ])('%s → %s', (value, expected) => {
    expect(formatUsd(value)).toBe(expected)
  })

  it('keeps three leading zeros plain', () => {
    expect(formatUsd(0.0004213)).toBe('$0.0004213')
  })
})

describe('USD signs and unknowns', () => {
  it('uses the typographic minus for negative amounts', () => {
    expect(formatUsd(-1150)).toBe(`${M}$1,150`)
    expect(formatUsd(-84.2)).toBe(`${M}$84.20`)
  })

  it('never shows a minus on zero', () => {
    expect(formatUsd(-0.001)).toBe(`${M}$0.001`)
    expect(formatUsd(-0)).toBe('$0.00')
  })

  it.each(unknownNumbers)('shows an en dash for %s', (value) => {
    expect(formatUsd(value)).toBe(UNKNOWN)
  })
})

describe('Percent: one decimal, always signed for changes', () => {
  it.each([
    [-12.4, `${M}12.4${S}%`],
    [3, `+3.0${S}%`],
    [0.04, `0.0${S}%`],
    [-0.04, `0.0${S}%`],
    [27.66, `+27.7${S}%`],
  ])('change %s → %s', (value, expected) => {
    expect(formatChangePercent(value)).toBe(expected)
  })

  it('omits the plus sign when not a change', () => {
    expect(formatPercent(61)).toBe(`61.0${S}%`)
    expect(formatPercent(-5)).toBe(`${M}5.0${S}%`)
  })

  it.each([
    [0.15, `0.2${S}%`],
    [1.15, `1.2${S}%`],
    [2.25, `2.3${S}%`],
    [0.14, `0.1${S}%`],
    [0.04, `0.0${S}%`],
    [-0.04, `0.0${S}%`],
    [-8.45, `${M}8.5${S}%`],
  ])('rounds a two-decimal percent half up: %s → %s', (value, expected) => {
    expect(formatPercent(value)).toBe(expected)
  })

  it.each(unknownNumbers)('shows an en dash for %s', (value) => {
    expect(formatPercent(value)).toBe(UNKNOWN)
    expect(formatChangePercent(value)).toBe(UNKNOWN)
  })
})

describe('Exit gap: one decimal, no sign, "gap" label', () => {
  it.each([
    [27.6, `27.6${S}%${S}gap`],
    [81.62, `81.6${S}%${S}gap`],
    [0, `0.0${S}%${S}gap`],
    [100, `100.0${S}%${S}gap`],
  ])('%s → %s', (value, expected) => {
    expect(formatGap(value)).toBe(expected)
  })

  it.each(unknownNumbers)('shows an en dash for %s', (value) => {
    expect(formatGap(value)).toBe(UNKNOWN)
  })
})

describe('Token amounts: compact above 10,000', () => {
  it.each([
    ['57812345.123456', 'WIF', '57.8M WIF'],
    ['10000', 'BONK', '10K BONK'],
    ['12345.678', 'JUP', '12.3K JUP'],
    ['999960', 'X', '1M X'],
    ['2500000000', 'BONK', '2.5B BONK'],
    ['1200000000000', 'PEPE', '1.2T PEPE'],
  ])('%s %s → %s', (balance, symbol, expected) => {
    expect(formatTokenAmount(balance, symbol)).toBe(expected)
  })

  it.each([
    ['9999.994', '9,999.99'],
    ['1234.5678', '1,234.57'],
    ['42', '42'],
    ['1.5', '1.5'],
    ['0.004213', '0.004213'],
    ['0.123456', '0.1235'],
    ['0.000004213', '0.0₅4213'],
    ['0', '0'],
  ])('below 10,000: %s → %s', (balance, expected) => {
    expect(formatTokenAmount(balance)).toBe(expected)
  })

  it.each([null, undefined, '', 'abc'])('shows an en dash for %s', (balance) => {
    expect(formatTokenAmount(balance, 'WIF')).toBe(UNKNOWN)
  })
})

describe('Time: relative under 24 h, else date', () => {
  const now = Date.parse('2026-12-13T12:00:00Z')

  it.each([
    ['2026-12-13T11:59:30Z', 'just now'],
    ['2026-12-13T12:00:20Z', 'just now'],
    ['2026-12-13T11:58:00Z', '2 min ago'],
    ['2026-12-13T11:01:00Z', '59 min ago'],
    ['2026-12-13T09:00:00Z', '3 h ago'],
    ['2026-12-12T12:00:01Z', '23 h ago'],
  ])('%s → %s', (value, expected) => {
    expect(formatTimeAgo(value, now)).toBe(expected)
  })

  it('shows the date from 24 hours on', () => {
    const value = '2026-12-10T12:00:00Z'
    const date = new Date(value)
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    expect(formatTimeAgo(value, now)).toBe(`${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`)
    expect(formatTimeAgo(value, now)).toMatch(/^\d{1,2} Dec 2026$/)
  })

  it.each([null, undefined, '', 'not a date'])('shows an en dash for %s', (value) => {
    expect(formatTimeAgo(value, now)).toBe(UNKNOWN)
  })
})

describe('Unknown / null: an en dash', () => {
  it('is the en dash character', () => {
    expect(UNKNOWN).toBe('–')
  })
})

describe('formatClockTime', () => {
  it.each([null, undefined, '', 'not a date'])('shows an en dash for %s', (value) => {
    expect(formatClockTime(value)).toBe(UNKNOWN)
  })

  it('formats a valid ISO time', () => {
    expect(formatClockTime('2026-12-13T08:05:09Z', 'en-GB')).toMatch(/^\d{2}:\d{2}:\d{2}$/)
  })
})

describe('formatChartTime', () => {
  const at = new Date(2026, 11, 12, 9, 5).getTime()
  it('shows the clock on the 24 h chart', () => expect(formatChartTime(at, '24h')).toBe('09:05'))
  it('adds the day on the 7 d chart', () => expect(formatChartTime(at, '7d')).toBe('12 Dec, 09:05'))
  it('turns a missing time into an en dash', () => {
    expect(formatChartTime(null, '24h')).toBe('–')
    expect(formatChartTime(Number.NaN, '7d')).toBe('–')
  })
})

describe('formatText', () => {
  it.each([null, undefined, '', Number.NaN, Number.POSITIVE_INFINITY])('shows an en dash for %s', (value) => {
    expect(formatText(value)).toBe(UNKNOWN)
  })

  it('keeps real values, including zero', () => {
    expect(formatText('0.1.0')).toBe('0.1.0')
    expect(formatText(0)).toBe('0')
  })
})

describe('minutesSince', () => {
  it('returns undefined without a time', () => {
    expect(minutesSince(undefined, 1_000_000)).toBeUndefined()
    expect(minutesSince(0, 1_000_000)).toBeUndefined()
  })

  it('counts whole minutes and never goes below zero', () => {
    expect(minutesSince(0 + 1, 1 + 150_000)).toBe(2)
    expect(minutesSince(2_000_000, 1_000_000)).toBe(0)
  })
})
