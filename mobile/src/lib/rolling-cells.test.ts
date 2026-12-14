import { describe, expect, it } from 'vitest'

import { rollingCells } from './rolling-cells'

describe('rollingCells', () => {
  it('rolls digits and keeps the rest still', () => {
    expect(rollingCells('$1,234.50')).toEqual([
      { key: 's9$', kind: 'static', char: '$' },
      { key: 'd8', kind: 'digit', digit: 1 },
      { key: 's7,', kind: 'static', char: ',' },
      { key: 'd6', kind: 'digit', digit: 2 },
      { key: 'd5', kind: 'digit', digit: 3 },
      { key: 'd4', kind: 'digit', digit: 4 },
      { key: 's3.', kind: 'static', char: '.' },
      { key: 'd2', kind: 'digit', digit: 5 },
      { key: 'd1', kind: 'digit', digit: 0 },
    ])
  })

  it('keeps the right-hand columns when the number grows', () => {
    const before = rollingCells('$999').map((cell) => cell.key)
    const after = rollingCells('$1,000').map((cell) => cell.key)
    expect(after.slice(-3)).toEqual(before.slice(-3))
  })

  it('treats an unknown value and subscript zeros as still characters', () => {
    expect(rollingCells('–')).toEqual([{ key: 's1–', kind: 'static', char: '–' }])
    const subscript = rollingCells('$0.0₅42')
    expect(subscript.find((cell) => cell.kind === 'static' && cell.char === '₅')).toBeDefined()
    expect(subscript.filter((cell) => cell.kind === 'digit')).toHaveLength(4)
  })
})
