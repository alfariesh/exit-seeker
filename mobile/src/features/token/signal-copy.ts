import type { IconName } from '@/components/icon/icon'
import type { SignalSegment, SignalTone as RowTone } from '@/components/signal-row'
import type { SignalId, SignalTone, TokenSignal } from '@/lib/api/contract'
import { formatPercent, formatText, formatTokenAmount, formatUsd } from '@/lib/format'

// Sentence templates for the token's "Why" list (DESIGN.md §6.4). The backend sends each signal as
// `{ id, tone, value, params }` (DATA.md §4); the wording, and only the wording, lives here.

export const MAX_SIGNAL_ROWS = 7

export type SignalLine = { id: SignalId; icon: IconName; tone: RowTone; segments: SignalSegment[] }

const tones: Record<SignalTone, RowTone> = { good: 'good', neutral: 'neutral', warn: 'caution', bad: 'danger' }

const icons: Record<SignalId, IconName> = {
  liquidity: 'liquidity',
  sell_pressure: 'swapVertical',
  holders_top10: 'users',
  your_rank: 'users',
  mint_authority: 'coins',
  freeze_authority: 'freeze',
  honeypot: 'warning',
  trust_score: 'shield',
  dev_holding: 'wallet',
}

const plain = (text: string): SignalSegment => ({ text })
const strong = (text: string): SignalSegment => ({ text, strong: true })

function number(value: number | boolean | null | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function rankSegments(signal: TokenSignal): SignalSegment[] {
  return [plain('You are holder '), strong(`#${formatText(number(signal.params.rank))}`), plain('.')]
}

function segmentsFor(signal: TokenSignal): SignalSegment[] {
  const { params } = signal
  switch (signal.id) {
    case 'liquidity': {
      const change = number(params.change1hPct)
      const pools = [plain('Pools hold '), strong(formatUsd(number(params.sellSideUsd))), plain(' on the sell side')]
      // A change that would print as 0.0 % is not worth a clause.
      if (change === null || formatPercent(change) === formatPercent(0)) return [...pools, plain('.')]
      return [
        ...pools,
        plain(change < 0 ? ', down ' : ', up '),
        strong(formatPercent(Math.abs(change))),
        plain(' in the last hour.'),
      ]
    }
    case 'sell_pressure':
      return [
        // Counts use the token-amount grouping: 1,801 and, past 10,000, 12.3K.
        strong(formatTokenAmount(number(params.sells))),
        plain(' sells vs '),
        strong(formatTokenAmount(number(params.buys))),
        plain(' buys in the last hour.'),
      ]
    case 'holders_top10':
      return [plain('Top 10 wallets hold '), strong(formatPercent(number(params.top10Pct))), plain('.')]
    case 'your_rank':
      return rankSegments(signal)
    case 'mint_authority':
      return [plain(params.enabled === true ? 'The creator can still mint new tokens.' : 'Minting is disabled.')]
    case 'freeze_authority':
      return [plain(params.enabled === true ? 'Accounts can be frozen by the issuer.' : 'Freezing is disabled.')]
    case 'honeypot':
      return [
        plain(
          params.isHoneypot === true
            ? 'Flagged as a honeypot: buyers may not be able to sell.'
            : 'Not flagged as a honeypot.',
        ),
      ]
    case 'trust_score':
      return [plain('Trust score '), strong(formatText(number(params.score))), plain(' out of 100.')]
    case 'dev_holding':
      return [plain('The creator still holds '), strong(formatPercent(number(params.pct))), plain('.')]
  }
}

/** The rows of the "Why" list, in the order the backend sent them, at most seven. */
export function signalLines(signals: TokenSignal[]): SignalLine[] {
  const hasHolders = signals.some((signal) => signal.id === 'holders_top10')
  const rank = signals.find((signal) => signal.id === 'your_rank')
  const lines: SignalLine[] = []

  for (const signal of signals) {
    // The holder rank reads as the second sentence of the top-10 row when both are known.
    if (signal.id === 'your_rank' && hasHolders) continue
    const segments = segmentsFor(signal)
    if (signal.id === 'holders_top10' && rank) segments.push(plain(' '), ...rankSegments(rank))
    lines.push({ id: signal.id, icon: icons[signal.id], tone: tones[signal.tone], segments })
  }
  return lines.slice(0, MAX_SIGNAL_ROWS)
}
