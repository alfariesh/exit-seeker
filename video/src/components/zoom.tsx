import { Easing, interpolate } from 'remotion'
import { color } from '../theme'

// A camera move onto one part of the phone screen: the phone flattens, grows and slides so the region sits in the
// middle of the frame, a lime frame lights it and the rest of the screen dims; then it eases back.
// Rects are in the phone screen's own pixels (1080 × 2340), the same as the recordings.
export type Rect = { x: number; y: number; w: number; h: number }
export type Zoom = {
  /** Seconds into the chapter when the move starts (timed to the narration). */
  at: number
  /** Seconds the move holds before easing back. */
  hold: number
  rect: Rect
  scale: number
}

const MOVE = 22
const camera = Easing.bezier(0.65, 0, 0.35, 1)
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export type ZoomState = { amount: number; zoom: Zoom | null }

export const zoomAt = (zooms: Zoom[] | undefined, frame: number, fps: number): ZoomState => {
  let best: ZoomState = { amount: 0, zoom: null }
  for (const zoom of zooms ?? []) {
    const start = zoom.at * fps
    const end = start + MOVE + zoom.hold * fps
    const amount = interpolate(frame, [start, start + MOVE, end, end + MOVE], [0, 1, 1, 0], {
      ...clamp,
      easing: camera,
    })
    if (amount > best.amount) best = { amount, zoom }
  }
  return best
}

// Drawn inside the phone screen, above the footage.
export const Spotlight: React.FC<{ state: ZoomState }> = ({ state }) => {
  if (!state.zoom || state.amount <= 0) return null
  const { rect } = state.zoom
  const a = state.amount
  return (
    <div
      style={{
        position: 'absolute',
        left: rect.x,
        top: rect.y,
        width: rect.w,
        height: rect.h,
        borderRadius: 36,
        border: `6px solid rgba(180,242,78,${0.9 * a})`,
        boxShadow: `0 0 0 4000px rgba(4,10,23,${0.5 * a}), 0 0 ${60 * a}px ${color.accent}66`,
        pointerEvents: 'none',
      }}
    />
  )
}
