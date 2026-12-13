// Turns a price series into SVG paths for a box of the given size. This is drawing geometry only: prices are
// scaled to pixels, never added up or converted. Replaced by react-native-wagmi-charts in Phase 2.4.

export type ChartSeriesPoint = { t: number; priceUsd: number }

export type ChartGeometry = {
  /** The price line. */
  line: string
  /** The same line closed along the bottom edge, for the soft fill under it. */
  area: string
  /** Where the line ends (the latest price). */
  end: { x: number; y: number }
}

const round = (value: number) => Math.round(value * 10) / 10

export function chartGeometry(
  points: ChartSeriesPoint[],
  width: number,
  height: number,
  inset = 6,
): ChartGeometry | null {
  if (points.length < 2 || width <= 0 || height <= inset * 2) return null

  const firstT = points[0].t
  const timeSpan = points[points.length - 1].t - firstT
  let min = Infinity
  let max = -Infinity
  for (const point of points) {
    if (point.priceUsd < min) min = point.priceUsd
    if (point.priceUsd > max) max = point.priceUsd
  }
  const priceSpan = max - min
  const drawable = height - inset * 2

  const coordinates = points.map((point, index) => ({
    // Without usable timestamps the points are spread evenly.
    x: round(timeSpan > 0 ? ((point.t - firstT) / timeSpan) * width : (index / (points.length - 1)) * width),
    // A flat series is drawn through the middle.
    y: round(priceSpan > 0 ? inset + (1 - (point.priceUsd - min) / priceSpan) * drawable : height / 2),
  }))

  const line = coordinates.map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'}${x} ${y}`).join(' ')
  const end = coordinates[coordinates.length - 1]
  return { line, area: `${line} L${end.x} ${height} L${coordinates[0].x} ${height} Z`, end }
}
