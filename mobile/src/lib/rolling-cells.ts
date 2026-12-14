// Splits a formatted amount ("$12,345.67") into the cells of a rolling number: digits roll, every other character
// ($ , . – and subscript zeros) stands still. Keys count from the right, so when a value grows from $999 to
// $1,000 the units column keeps its identity and only the new columns on the left are added.

export type RollingCell = { key: string; kind: 'digit'; digit: number } | { key: string; kind: 'static'; char: string }

const ASCII_DIGIT = /^[0-9]$/

export function rollingCells(text: string): RollingCell[] {
  const chars = Array.from(text)
  return chars.map((char, index) => {
    const fromRight = chars.length - index
    if (ASCII_DIGIT.test(char)) return { key: `d${fromRight}`, kind: 'digit', digit: Number(char) }
    // A static cell's key carries its character: a "," that becomes a "." is a different glyph, not a roll.
    return { key: `s${fromRight}${char}`, kind: 'static', char }
  })
}
