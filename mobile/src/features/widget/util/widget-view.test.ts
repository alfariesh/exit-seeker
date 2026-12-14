import { describe, expect, it } from 'vitest'

import type { WidgetSummary } from './widget-summary'
import { widgetStamp, widgetView } from './widget-view'

// Built from local parts, like the phone does, so the test passes in any time zone.
const at = (day: number, hour: number, minute: number) => new Date(2026, 11, day, hour, minute).getTime()
const iso = (time: number) => new Date(time).toISOString()

const summary: WidgetSummary = {
  address: 'Wa11et1111111111111111111111111111111111111',
  walletLabel: 'Sample wallet A',
  paperTotalUsd: 4184,
  exitTotalUsd: 3034,
  gapPct: 27.5,
  gapUsd: 1150,
  holdingsCount: 3,
  worst: { mint: 'TAIL-mint', symbol: 'TAIL', grade: 'trapped', paperValueUsd: 1900, exitValueUsd: 1240 },
  updatedAt: iso(at(14, 14, 5)),
}

describe('widgetStamp', () => {
  it('is a clock time on the same day and adds the date after that', () => {
    expect(widgetStamp(iso(at(14, 14, 5)), at(14, 14, 40))).toEqual({
      stamp: 'Updated 14:05',
      stampShort: 'Updated 14:05',
    })
    expect(widgetStamp(iso(at(13, 9, 30)), at(14, 14, 40))).toEqual({
      stamp: 'Updated 13 Dec, 09:30',
      stampShort: '13 Dec, 09:30',
    })
  })

  it('is an en dash for a time it cannot read', () => {
    expect(widgetStamp('not a time', at(14, 14, 40)).stamp).toBe('Updated –')
  })
})

describe('widgetView', () => {
  const now = at(14, 14, 40)

  it('asks to open the app when there are no values yet', () => {
    expect(widgetView(null, now)).toEqual({ kind: 'none' })
  })

  it('says so when the wallet holds nothing', () => {
    expect(widgetView({ ...summary, holdingsCount: 0, worst: null }, now)).toEqual({
      kind: 'empty',
      walletLabel: 'Sample wallet A',
      stamp: 'Updated 14:05',
      stampShort: 'Updated 14:05',
    })
  })

  it('formats the last known values with their time', () => {
    const view = widgetView(summary, now)
    expect(view).toMatchObject({
      kind: 'values',
      stamp: 'Updated 14:05',
      exit: '$3,034',
      paper: '$4,184',
      gapLine: 'You would leave $1,150 (27.5\u00a0%) behind',
      gapShort: '27.5\u00a0%\u00a0gap',
      gapPct: 27.5,
      worst: { symbol: 'TAIL', grade: 'trapped', gradeLabel: 'Trapped', values: '$1,240 of $1,900' },
    })
  })

  it('puts a tiny gap into words and leaves an unknown gap out', () => {
    const tiny = widgetView({ ...summary, gapPct: 0.01, gapUsd: 0.4 }, now)
    expect(tiny).toMatchObject({ gapLine: 'You would leave almost nothing behind' })
    const unknown = widgetView({ ...summary, gapPct: null, gapUsd: null }, now)
    expect(unknown).toMatchObject({ gapLine: null, gapShort: '–', gapPct: null })
  })

  it('shortens a very long token symbol', () => {
    const worst = {
      mint: 'X',
      symbol: 'SUPERLONGSYMBOLNAME',
      grade: 'tight',
      paperValueUsd: 10,
      exitValueUsd: 9,
    } as const
    const view = widgetView({ ...summary, worst }, now)
    expect(view).toMatchObject({ worst: { symbol: 'SUPERLONG…' } })
  })

  it('shows an en dash for a value the backend did not send', () => {
    const view = widgetView(
      { ...summary, worst: { mint: 'X', symbol: 'GONE', grade: 'no_exit', paperValueUsd: 12.5, exitValueUsd: null } },
      now,
    )
    expect(view).toMatchObject({ worst: { values: '– of $12.50', gradeLabel: 'No exit' } })
  })
})
