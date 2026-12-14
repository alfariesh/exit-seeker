// Geometry of a coach mark (DESIGN.md §6.0.1): where the spotlight's hole goes and where its card sits. Pure, so
// it is unit tested; the overlay only draws what these return. All values are in dp, from the window's top left.

export type Rect = { x: number; y: number; width: number; height: number }

/** The window and the system bars that cover its top and bottom edges. */
export type Viewport = { width: number; height: number; top: number; bottom: number }

export type Hole = Rect & { radius: number }

export type CardPlacement = {
  /** `below`: the card's top is `offset` from the window's top. `above`: its bottom is `offset` from the bottom. */
  side: 'below' | 'above'
  offset: number
  /** Centre of the arrow that points at the hole, from the card's left edge. */
  arrowX: number
}

/** Air between a target and the edge of its hole. */
export const HOLE_PADDING = 6
/** A target with less of itself on screen than this is not pointed at. */
export const MIN_VISIBLE = 40
/** The card's distance from the window's sides. */
export const CARD_MARGIN = 16
/** Between the hole and the card, room for the arrow. */
export const CARD_GAP = 14
/** The arrow stays this far inside the card's rounded corners. */
const ARROW_INSET = 28

/** The part of a target between the system bars, or null when too little of it is on screen to point at. */
export function visiblePart(rect: Rect, viewport: Viewport): Rect | null {
  if (rect.width <= 0 || rect.height <= 0) return null
  const top = Math.max(rect.y, viewport.top)
  const bottom = Math.min(rect.y + rect.height, viewport.height - viewport.bottom)
  if (bottom - top < Math.min(MIN_VISIBLE, rect.height)) return null
  return { x: rect.x, y: top, width: rect.width, height: bottom - top }
}

/** The spotlight around a visible target: a little larger than it, inside the window, corners that fit. */
export function holeFor(rect: Rect, radius: number, viewport: Viewport): Hole {
  const left = Math.max(rect.x - HOLE_PADDING, 0)
  const right = Math.min(rect.x + rect.width + HOLE_PADDING, viewport.width)
  const top = Math.max(rect.y - HOLE_PADDING, 0)
  const bottom = Math.min(rect.y + rect.height + HOLE_PADDING, viewport.height)
  const width = right - left
  const height = bottom - top
  return { x: left, y: top, width, height, radius: Math.min(radius + HOLE_PADDING, width / 2, height / 2) }
}

/** The card goes on the side of the hole with more room; its arrow points at the hole's centre. */
export function placeCard(hole: Hole, viewport: Viewport): CardPlacement {
  const spaceAbove = hole.y - viewport.top
  const spaceBelow = viewport.height - viewport.bottom - (hole.y + hole.height)
  const side = spaceBelow >= spaceAbove ? 'below' : 'above'
  const offset = side === 'below' ? hole.y + hole.height + CARD_GAP : viewport.height - hole.y + CARD_GAP
  const cardWidth = viewport.width - CARD_MARGIN * 2
  const centre = hole.x + hole.width / 2 - CARD_MARGIN
  const arrowX = Math.min(Math.max(centre, ARROW_INSET), cardWidth - ARROW_INSET)
  return { side, offset, arrowX }
}

/** An SVG path that covers the window except for the hole (even-odd fill). */
export function spotlightPath(viewport: Pick<Viewport, 'width' | 'height'>, hole: Hole): string {
  const { x, y, width, height } = hole
  const r = hole.radius
  const outer = `M0 0H${viewport.width}V${viewport.height}H0Z`
  const inner =
    `M${x + r} ${y}H${x + width - r}A${r} ${r} 0 0 1 ${x + width} ${y + r}` +
    `V${y + height - r}A${r} ${r} 0 0 1 ${x + width - r} ${y + height}` +
    `H${x + r}A${r} ${r} 0 0 1 ${x} ${y + height - r}` +
    `V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`
  return outer + inner
}
