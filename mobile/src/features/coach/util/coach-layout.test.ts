import { describe, expect, it } from 'vitest'

import { CARD_GAP, CARD_MARGIN, HOLE_PADDING, holeFor, placeCard, spotlightPath, visiblePart } from './coach-layout'

const viewport = { width: 400, height: 800, top: 40, bottom: 20 }

describe('visiblePart', () => {
  it('keeps a target that is fully on screen', () => {
    expect(visiblePart({ x: 16, y: 100, width: 368, height: 80 }, viewport)).toEqual({
      x: 16,
      y: 100,
      width: 368,
      height: 80,
    })
  })

  it('cuts a tall target at the bottom system bar', () => {
    expect(visiblePart({ x: 16, y: 600, width: 368, height: 400 }, viewport)).toEqual({
      x: 16,
      y: 600,
      width: 368,
      height: 180,
    })
  })

  it('cuts a target that starts under the status bar', () => {
    expect(visiblePart({ x: 0, y: 0, width: 100, height: 100 }, viewport)?.y).toBe(40)
  })

  it('drops a target below the fold or with too little of it showing', () => {
    expect(visiblePart({ x: 16, y: 900, width: 368, height: 80 }, viewport)).toBeNull()
    expect(visiblePart({ x: 16, y: 760, width: 368, height: 80 }, viewport)).toBeNull()
  })

  it('keeps a small target that is wholly visible', () => {
    expect(visiblePart({ x: 16, y: 100, width: 30, height: 24 }, viewport)?.height).toBe(24)
  })

  it('drops a target that has not been laid out', () => {
    expect(visiblePart({ x: 0, y: 0, width: 0, height: 0 }, viewport)).toBeNull()
  })
})

describe('holeFor', () => {
  it('pads the target and keeps its corner radius', () => {
    expect(holeFor({ x: 16, y: 100, width: 368, height: 80 }, 24, viewport)).toEqual({
      x: 16 - HOLE_PADDING,
      y: 100 - HOLE_PADDING,
      width: 368 + HOLE_PADDING * 2,
      height: 80 + HOLE_PADDING * 2,
      radius: 24 + HOLE_PADDING,
    })
  })

  it('stays inside the window', () => {
    const hole = holeFor({ x: 0, y: 2, width: 400, height: 60 }, 0, viewport)
    expect(hole.x).toBe(0)
    expect(hole.y).toBe(0)
    expect(hole.width).toBe(400)
  })

  it('never rounds more than half the shorter side', () => {
    expect(holeFor({ x: 100, y: 700, width: 80, height: 40 }, 999, viewport).radius).toBe(26)
  })
})

describe('placeCard', () => {
  it('puts the card under a hole near the top', () => {
    const hole = holeFor({ x: 16, y: 100, width: 368, height: 80 }, 24, viewport)
    const placement = placeCard(hole, viewport)
    expect(placement.side).toBe('below')
    expect(placement.offset).toBe(hole.y + hole.height + CARD_GAP)
  })

  it('puts the card over a hole near the bottom, measured from the bottom edge', () => {
    const hole = holeFor({ x: 140, y: 720, width: 120, height: 56 }, 28, viewport)
    const placement = placeCard(hole, viewport)
    expect(placement.side).toBe('above')
    expect(placement.offset).toBe(viewport.height - hole.y + CARD_GAP)
  })

  it('points the arrow at the centre of the hole, from the card edge', () => {
    const hole = holeFor({ x: 140, y: 720, width: 120, height: 56 }, 28, viewport)
    expect(placeCard(hole, viewport).arrowX).toBe(200 - CARD_MARGIN)
  })

  it('keeps the arrow off the card corners', () => {
    const left = holeFor({ x: 0, y: 720, width: 20, height: 56 }, 0, viewport)
    const right = holeFor({ x: 390, y: 720, width: 10, height: 56 }, 0, viewport)
    expect(placeCard(left, viewport).arrowX).toBe(28)
    expect(placeCard(right, viewport).arrowX).toBe(400 - CARD_MARGIN * 2 - 28)
  })
})

describe('spotlightPath', () => {
  it('draws the window, then the rounded hole', () => {
    const path = spotlightPath(viewport, { x: 10, y: 20, width: 100, height: 50, radius: 8 })
    expect(path.startsWith('M0 0H400V800H0Z')).toBe(true)
    expect(path).toContain('M18 20H102A8 8 0 0 1 110 28')
    expect(path.endsWith('Z')).toBe(true)
  })
})
