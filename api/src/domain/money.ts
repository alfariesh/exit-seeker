// Rounding for the API contract (DATA.md §6): money is USD with 2 decimals at or above $1 and 6 significant
// digits below; percentages carry 2 decimals. Rounding happens once, at the edge; sums use unrounded values.

export function roundUsd(value: number): number {
  if (!Number.isFinite(value)) return 0
  if (Math.abs(value) >= 1) return roundHalfAwayFromZero(value, 2)
  if (value === 0) return 0
  return Number(value.toPrecision(6))
}

export function roundPct(value: number): number {
  if (!Number.isFinite(value)) return 0
  return roundHalfAwayFromZero(value, 2)
}

// Math.round rounds -0.5 up to 0; rounding the magnitude keeps a loss and a gain of the same size symmetric.
function roundHalfAwayFromZero(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return (Math.sign(value) * Math.round(Math.abs(value) * factor)) / factor || 0
}

export function roundUsdOrNull(value: number | null): number | null {
  return value === null ? null : roundUsd(value)
}

export function roundPctOrNull(value: number | null): number | null {
  return value === null ? null : roundPct(value)
}
