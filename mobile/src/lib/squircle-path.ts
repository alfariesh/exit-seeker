// An SVG path for a square with "smoothed" corners — the squircle used for app icons — after Figma's corner
// smoothing (the method published by Figma and MIT-implemented in figma-squircle). Each corner is a short circular
// arc between two cubic Béziers that ease into the straight sides, so the curve starts (1 + smoothing) × radius
// from the corner instead of at the radius. Drawn with react-native-svg because the native squircle view did not
// smooth on React Native 0.88 (D-026).

export type SquircleOptions = {
  /** Side length of the square. */
  size: number
  /** Corner radius of the arc part, as in a plain rounded square. */
  radius: number
  /** 0 = plain rounded square, 1 = smoothest. Clamped so the corners never overlap. */
  smoothing: number
}

type Corner = { a: number; b: number; c: number; d: number; p: number; arc: number; r: number }

function cornerParams({ size, radius, smoothing }: SquircleOptions): Corner {
  const budget = size / 2
  const r = Math.min(Math.max(radius, 0), budget)
  if (r === 0) return { a: 0, b: 0, c: 0, d: 0, p: 0, arc: 0, r: 0 }

  const s = Math.min(Math.max(smoothing, 0), budget / r - 1)
  const p = Math.min((1 + s) * r, budget)
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const arcMeasure = 90 * (1 - s)
  const arc = Math.sin(toRad(arcMeasure / 2)) * r * Math.SQRT2
  const alpha = (90 - arcMeasure) / 2
  const p3ToP4 = r * Math.tan(toRad(alpha / 2))
  const beta = 45 * s
  const c = p3ToP4 * Math.cos(toRad(beta))
  const d = c * Math.tan(toRad(beta))
  const b = (p - arc - c - d) / 3
  return { a: 2 * b, b, c, d, p, arc, r }
}

const n = (value: number) => Number(value.toFixed(3))

/** The closed path, starting at the top edge and going clockwise. */
export function squirclePath(options: SquircleOptions): string {
  const { size } = options
  const { a, b, c, d, p, arc, r } = cornerParams(options)
  const ab = a + b
  const abc = a + b + c
  const bc = b + c
  const arcTo = (dx: number, dy: number) => `a ${n(r)} ${n(r)} 0 0 1 ${n(dx)} ${n(dy)}`
  const curve = (...v: number[]) => `c ${v.map(n).join(' ')}`

  return [
    `M ${n(size - p)} 0`,
    curve(a, 0, ab, 0, abc, d),
    arcTo(arc, arc),
    curve(d, c, d, bc, d, abc),
    `L ${n(size)} ${n(size - p)}`,
    curve(0, a, 0, ab, -d, abc),
    arcTo(-arc, arc),
    curve(-c, d, -bc, d, -abc, d),
    `L ${n(p)} ${n(size)}`,
    curve(-a, 0, -ab, 0, -abc, -d),
    arcTo(-arc, -arc),
    curve(-d, -c, -d, -bc, -d, -abc),
    `L 0 ${n(p)}`,
    curve(0, -a, 0, -ab, d, -abc),
    arcTo(arc, -arc),
    curve(c, -d, bc, -d, abc, -d),
    'Z',
  ].join(' ')
}
