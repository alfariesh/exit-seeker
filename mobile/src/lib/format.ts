// Display formatting. Screens never format values themselves (CLAUDE.md, "the backend computes, the app renders").

export const UNKNOWN = '–'

export function formatClockTime(value: string | number | null | undefined, locale?: string): string {
  if (value === null || value === undefined || value === '') return UNKNOWN
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return UNKNOWN
  return date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

export function formatText(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return UNKNOWN
  if (typeof value === 'number' && !Number.isFinite(value)) return UNKNOWN
  return String(value)
}

// Whole minutes since `updatedAt`; undefined when there is no time to compare.
export function minutesSince(updatedAt: number | undefined, now: number): number | undefined {
  if (!updatedAt) return undefined
  return Math.max(0, Math.floor((now - updatedAt) / 60_000))
}
