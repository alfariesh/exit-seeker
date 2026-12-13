import { describe, expect, it } from 'vitest'

import { formatClockTime, formatText, minutesSince, UNKNOWN } from './format'

describe('formatClockTime', () => {
  it.each([null, undefined, '', 'not a date'])('shows an en dash for %s', (value) => {
    expect(formatClockTime(value)).toBe(UNKNOWN)
  })

  it('formats a valid ISO time', () => {
    expect(formatClockTime('2026-12-13T08:05:09Z', 'en-GB')).toMatch(/^\d{2}:\d{2}:\d{2}$/)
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
