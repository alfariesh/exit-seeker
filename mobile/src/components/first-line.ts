import type { ViewStyle } from 'react-native'

// Where the middle of a line of text sits, from the top of its box. Android puts all of a line's extra height above
// its glyphs (D-026), so a 16/24 line's glyphs are centred 14 dp down, not 12; a 14/20 line's 11.5 dp down; a
// 12/16 line's 9 dp down.
const glyphMiddle = { body: 14, bodySm: 11.5, bodyXs: 9 } as const

/**
 * The top margin that centres something `height` dp tall on the first line of a row's title, so icons, chevrons
 * and chips stay level with that line however many lines the row grows to (D-049).
 */
export function firstLineOffset(height: number, line: keyof typeof glyphMiddle = 'body'): ViewStyle {
  return { marginTop: Math.max(0, Math.round(glyphMiddle[line] - height / 2)) }
}

/** The top margin that puts a smaller line of text (a trailing value) level with the title's first line. */
export function firstLineTextOffset(line: Exclude<keyof typeof glyphMiddle, 'body'>): ViewStyle {
  return { marginTop: Math.round(glyphMiddle.body - glyphMiddle[line]) }
}

/** A small chip with a `tightLineBox.xs` label: 15 dp of text with 2 dp above and below. */
export const CHIP_SM_HEIGHT = 19
