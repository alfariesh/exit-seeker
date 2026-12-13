import { describe, expect, it } from 'vitest'

import { chartGeometry } from './chart-path'

describe('chartGeometry', () => {
  it('needs at least two points and a real box', () => {
    expect(chartGeometry([], 300, 120)).toBeNull()
    expect(chartGeometry([{ t: 0, priceUsd: 1 }], 300, 120)).toBeNull()
    expect(
      chartGeometry(
        [
          { t: 0, priceUsd: 1 },
          { t: 1, priceUsd: 2 },
        ],
        0,
        120,
      ),
    ).toBeNull()
  })

  it('puts the lowest price at the bottom inset and the highest at the top inset', () => {
    const geometry = chartGeometry(
      [
        { t: 0, priceUsd: 1 },
        { t: 50, priceUsd: 3 },
        { t: 100, priceUsd: 2 },
      ],
      200,
      100,
      10,
    )
    expect(geometry?.line).toBe('M0 90 L100 10 L200 50')
    expect(geometry?.area).toBe('M0 90 L100 10 L200 50 L200 100 L0 100 Z')
    expect(geometry?.end).toEqual({ x: 200, y: 50 })
  })

  it('draws a flat series through the middle', () => {
    const geometry = chartGeometry(
      [
        { t: 0, priceUsd: 5 },
        { t: 10, priceUsd: 5 },
      ],
      100,
      80,
    )
    expect(geometry?.line).toBe('M0 40 L100 40')
  })

  it('spreads points evenly when the timestamps are all the same', () => {
    const geometry = chartGeometry(
      [
        { t: 7, priceUsd: 1 },
        { t: 7, priceUsd: 2 },
        { t: 7, priceUsd: 1 },
      ],
      100,
      100,
      0,
    )
    expect(geometry?.line).toBe('M0 100 L50 0 L100 100')
  })
})
