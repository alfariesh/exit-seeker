import type { TextStyle } from 'react-native'

// Tabular figures keep columns of numbers aligned (DESIGN.md §3). Inter ships the `tnum` feature.
export const tabularNums: TextStyle = { fontVariant: ['tabular-nums'] }

// Android puts all the extra line height of a text above its glyphs (and adds font padding on top), so a 16/24
// symbol sits 3 dp lower in its box than a 12/16 chip label in its own, and a centred chip looked raised next to it
// (measured on the Redmi, D-026). Text that is centred against a chip uses Inter's natural line height instead.
// Values are 1.21 × the font size (Inter's ascent + descent), rounded up; font scaling scales them with the text.
export const tightLineBox = {
  body: { includeFontPadding: false, lineHeight: 20 },
  xs: { includeFontPadding: false, lineHeight: 15 },
} as const satisfies Record<string, TextStyle>
