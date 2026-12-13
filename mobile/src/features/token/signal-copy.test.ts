import { describe, expect, it } from 'vitest'

import type { TokenSignal } from '@/lib/api/contract'
import type { SignalLine } from './signal-copy'
import { MAX_SIGNAL_ROWS, signalLines } from './signal-copy'

const text = (line: SignalLine | undefined) =>
  (line?.segments ?? [])
    .map((segment) => segment.text)
    .join('')
    .replace(/ /g, ' ')

const signal = (id: TokenSignal['id'], params: TokenSignal['params'], tone: TokenSignal['tone'] = 'neutral') =>
  ({ id, tone, value: null, params }) satisfies TokenSignal

describe('signalLines', () => {
  it('writes the liquidity sentence with the direction of the change', () => {
    const [down] = signalLines([signal('liquidity', { sellSideUsd: 41_200, change1hPct: -18 }, 'bad')])
    expect(text(down)).toBe('Pools hold $41,200 on the sell side, down 18.0 % in the last hour.')
    expect(down?.tone).toBe('danger')
    expect(down?.segments.filter((segment) => segment.strong).map((segment) => segment.text)).toHaveLength(2)

    const [up] = signalLines([signal('liquidity', { sellSideUsd: 18_400_000, change1hPct: 0.4 })])
    expect(text(up)).toBe('Pools hold $18,400,000 on the sell side, up 0.4 % in the last hour.')
  })

  it('leaves the change out when it is flat or unknown', () => {
    const [flat] = signalLines([signal('liquidity', { sellSideUsd: 301_000_000, change1hPct: 0 })])
    expect(text(flat)).toBe('Pools hold $301,000,000 on the sell side.')
    const [unknown] = signalLines([signal('liquidity', { sellSideUsd: null, change1hPct: null })])
    expect(text(unknown)).toBe('Pools hold – on the sell side.')
  })

  it('joins the holder rank to the top-10 row', () => {
    const lines = signalLines([signal('holders_top10', { top10Pct: 61 }, 'warn'), signal('your_rank', { rank: 37 })])
    expect(lines).toHaveLength(1)
    expect(text(lines[0])).toBe('Top 10 wallets hold 61.0 %. You are holder #37.')
    expect(lines[0]?.tone).toBe('caution')
  })

  it('keeps the rank as its own row when the top-10 share is missing', () => {
    expect(text(signalLines([signal('your_rank', { rank: 4 })])[0])).toBe('You are holder #4.')
  })

  it('states authorities and flags both ways', () => {
    const lines = signalLines([
      signal('sell_pressure', { sells: 74, buys: 12 }),
      signal('mint_authority', { enabled: true }),
      signal('mint_authority', { enabled: false }),
      signal('freeze_authority', { enabled: true }),
      signal('freeze_authority', { enabled: false }),
      signal('honeypot', { isHoneypot: true }),
      signal('trust_score', { score: 44 }),
    ])
    expect(lines.map(text)).toEqual([
      '74 sells vs 12 buys in the last hour.',
      'The creator can still mint new tokens.',
      'Minting is disabled.',
      'Accounts can be frozen by the issuer.',
      'Freezing is disabled.',
      'Flagged as a honeypot: buyers may not be able to sell.',
      'Trust score 44 out of 100.',
    ])
  })

  it('groups large trade counts', () => {
    const [busy] = signalLines([signal('sell_pressure', { sells: 1801, buys: 22_490 })])
    expect(text(busy)).toBe('1,801 sells vs 22.5K buys in the last hour.')
  })

  it('shows at most seven rows', () => {
    const many = Array.from({ length: 10 }, () => signal('dev_holding', { pct: 14 }))
    expect(signalLines(many)).toHaveLength(MAX_SIGNAL_ROWS)
    expect(text(signalLines(many)[0])).toBe('The creator still holds 14.0 %.')
  })
})
