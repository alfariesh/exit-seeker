import { describe, expect, it } from 'vitest'

import { amountSize, amountWidth, textWidth } from './widget-fit'

describe('amountSize', () => {
  it('keeps the full size when the amount fits', () => {
    expect(amountSize('$3,034', 32, 300)).toBe(32)
  })

  it('shrinks a long amount until it fits its room', () => {
    const size = amountSize('$9,876,543', 32, 228)
    expect(size).toBeLessThan(32)
    expect(amountWidth('$9,876,543', size)).toBeLessThanOrEqual(228)
  })

  it('never goes below a readable size', () => {
    expect(amountSize('$999,999,999,999', 32, 60)).toBe(12)
  })
})

describe('widths', () => {
  it('counts commas and points as narrow', () => {
    expect(amountWidth('$1,000', 10)).toBeLessThan(amountWidth('$10000', 10))
  })

  it('grows with the text and its weight', () => {
    expect(textWidth('Trapped', 10)).toBeLessThan(textWidth('Trapped!', 10))
    expect(textWidth('TAIL', 12, 'semibold')).toBeGreaterThan(textWidth('TAIL', 12))
  })
})
