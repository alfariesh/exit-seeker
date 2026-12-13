import type { Grade } from '../contract'

// Grade bands from DATA.md §3 "Grades", as gap percentages (0..100). Changing one needs a DECISIONS.md entry.
export const GRADE_THRESHOLDS_PCT = {
  thin: 1,
  tight: 5,
  trapped: 20,
} as const

/** The grade of a priced position with usable liquidity, from its exit gap in percent. */
export function gradeForGap(gapPct: number): Exclude<Grade, 'no_exit' | 'unpriced'> {
  if (gapPct < GRADE_THRESHOLDS_PCT.thin) return 'liquid'
  if (gapPct < GRADE_THRESHOLDS_PCT.tight) return 'thin'
  if (gapPct < GRADE_THRESHOLDS_PCT.trapped) return 'tight'
  return 'trapped'
}
