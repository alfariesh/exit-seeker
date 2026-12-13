import { describe, expect, it } from 'vitest'

import { squirclePath } from './squircle-path'

// Follows the path's moves; it should end at the left end of the top edge, so Z draws that straight edge.
function endPoint(path: string): { x: number; y: number } {
  const tokens = path.split(' ')
  let x = 0
  let y = 0
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]
    if (t === 'M' || t === 'L') {
      x = Number(tokens[i + 1])
      y = Number(tokens[i + 2])
      i += 2
    } else if (t === 'c') {
      x += Number(tokens[i + 5])
      y += Number(tokens[i + 6])
      i += 6
    } else if (t === 'a') {
      x += Number(tokens[i + 6])
      y += Number(tokens[i + 7])
      i += 7
    }
  }
  return { x, y }
}

describe('squirclePath', () => {
  it('starts (1 + smoothing) × radius before the top-right corner', () => {
    expect(squirclePath({ size: 40, radius: 10, smoothing: 0.6 }).startsWith('M 24 0 ')).toBe(true)
  })

  it('ends at the top-left corner curve, leaving Z to draw the top edge', () => {
    for (const smoothing of [0, 0.6, 1]) {
      const end = endPoint(squirclePath({ size: 40, radius: 10, smoothing }))
      expect(end.x).toBeCloseTo((1 + smoothing) * 10, 2)
      expect(end.y).toBeCloseTo(0, 2)
    }
  })

  it('clamps the curve to half the side so corners never overlap', () => {
    expect(squirclePath({ size: 40, radius: 15, smoothing: 1 }).startsWith('M 20 0 ')).toBe(true)
    expect(squirclePath({ size: 40, radius: 30, smoothing: 0 }).startsWith('M 20 0 ')).toBe(true)
  })

  it('is a plain square when the radius is zero', () => {
    expect(squirclePath({ size: 10, radius: 0, smoothing: 1 })).toContain('L 10 10')
  })

  it('never produces NaN', () => {
    expect(squirclePath({ size: 56, radius: 14, smoothing: 1 })).not.toContain('NaN')
  })
})
