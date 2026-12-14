import type { Grade } from '@/lib/api/contract'
import { gradeCopy, valueCopy } from '@/lib/copy'
import { formatChartTime, formatGap, formatPercent, formatUsd } from '@/lib/format'
import { widgetCopy } from '../widget-copy'
import type { WidgetSummary } from './widget-summary'

// Everything the widget prints, already formatted (the widget file only lays it out). Three states, never a blank
// "Loading" (PRODUCT.md §6.7): no values yet, an empty wallet, or the last known values with their time.
export type WidgetView =
  | { kind: 'none' }
  | ({ kind: 'empty'; walletLabel: string } & Stamps)
  | ({
      kind: 'values'
      walletLabel: string
      exit: string
      paper: string
      /** "You would leave $1,150 (27.6 %) behind"; null when the backend sent no gap. */
      gapLine: string | null
      /** "27.6 % gap", for the small widget. */
      gapShort: string
      /** 0..100 for the meter's proportions; null draws an empty meter. */
      gapPct: number | null
      worst: { mint: string; symbol: string; grade: Grade; gradeLabel: string; values: string } | null
      a11yLabel: string
    } & Stamps)

type Stamps = {
  /** "Updated 14:05" · "Updated 13 Dec, 09:30". */
  stamp: string
  /** For the small widget, where a date leaves no room for the word: "Updated 14:05" · "13 Dec, 09:30". */
  stampShort: string
}

// Token symbols are free text (spam tokens use long ones); the widget has one short line for it.
const SYMBOL_MAX = 10

// A gap that would print as "0.0 %" reads better as words (same rule as the portfolio card).
const NEGLIGIBLE_GAP_PCT = 0.05

/**
 * When the values were current, as a clock time. A widget is a still picture between updates, so a relative age
 * ("2 min ago") would be wrong minutes later; a time stays true. Another day adds the date.
 */
export function widgetStamp(updatedAt: string, now: number): Stamps {
  const time = Date.parse(updatedAt)
  if (!Number.isFinite(time)) {
    const unknown = widgetCopy.updated(formatChartTime(undefined, '24h'))
    return { stamp: unknown, stampShort: unknown }
  }
  const then = new Date(time)
  const today = new Date(now)
  const sameDay =
    then.getFullYear() === today.getFullYear() &&
    then.getMonth() === today.getMonth() &&
    then.getDate() === today.getDate()
  const text = formatChartTime(time, sameDay ? '24h' : '7d')
  return { stamp: widgetCopy.updated(text), stampShort: sameDay ? widgetCopy.updated(text) : text }
}

function shortSymbol(symbol: string): string {
  const letters = Array.from(symbol.trim())
  return letters.length > SYMBOL_MAX ? `${letters.slice(0, SYMBOL_MAX - 1).join('')}…` : letters.join('')
}

function gapSentence(gapPct: number | null, gapUsd: number | null): string | null {
  if (gapPct === null) return null
  if (gapPct < NEGLIGIBLE_GAP_PCT) return valueCopy.leaveNothing
  const percent = formatPercent(gapPct)
  return gapUsd === null ? valueCopy.leaveBehindPercent(percent) : valueCopy.leaveBehind(formatUsd(gapUsd), percent)
}

export function widgetView(summary: WidgetSummary | null, now: number): WidgetView {
  if (summary === null) return { kind: 'none' }
  const stamps = widgetStamp(summary.updatedAt, now)
  if (summary.holdingsCount === 0) return { kind: 'empty', walletLabel: summary.walletLabel, ...stamps }

  const exit = formatUsd(summary.exitTotalUsd)
  const paper = formatUsd(summary.paperTotalUsd)
  const gapLine = gapSentence(summary.gapPct, summary.gapUsd)
  const { worst } = summary
  return {
    kind: 'values',
    walletLabel: summary.walletLabel,
    ...stamps,
    exit,
    paper,
    gapLine,
    gapShort: formatGap(summary.gapPct),
    gapPct: summary.gapPct,
    worst: worst && {
      mint: worst.mint,
      symbol: shortSymbol(worst.symbol),
      grade: worst.grade,
      gradeLabel: gradeCopy[worst.grade],
      values: widgetCopy.exitOfPaper(formatUsd(worst.exitValueUsd), formatUsd(worst.paperValueUsd)),
    },
    a11yLabel: widgetCopy.a11yValues(exit, paper, gapLine, stamps.stamp),
  }
}
