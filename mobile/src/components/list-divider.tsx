import { Separator } from 'heroui-native/separator'

// Where the row's text starts: item padding (16) + leading visual + gap (12). The line runs from there to the
// card's edge, so the leading icons stay one uninterrupted column (D-026). Rows with no leading icon get a line
// across the whole card (D-038). The card itself has no side padding: each row pads itself.
const insets = {
  /** After a HoldingRow or an alarm row (40 dp token icon). */
  token: 16 + 40 + 12,
  /** After a SettingRow (22 dp icon). */
  icon: 16 + 22 + 12,
  /** After a SignalRow (20 dp icon). */
  signal: 16 + 20 + 12,
  /** Between rows of text only: edge to edge. */
  full: 0,
} as const

export type ListDividerProps = { inset: keyof typeof insets }

/** A hairline between rows of a list card. */
export function ListDivider({ inset }: ListDividerProps) {
  // Inline: an `ml-17` class rendered no inset on the Redmi (cause not found), the style does.
  return <Separator style={{ marginStart: insets[inset] }} variant="thin" />
}
