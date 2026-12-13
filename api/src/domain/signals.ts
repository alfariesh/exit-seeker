import type { SignalTone, TokenSignal } from '../contract'
import { MIN_RESERVE_USD } from './exit-value'
import { roundPct, roundUsd } from './money'

// Door signals (DATA.md §4): the facts that explain a grade, each with a tone. The app turns them into sentences.
// Thresholds live here; changing one needs a DECISIONS.md entry.

export const SIGNAL_THRESHOLDS = {
  /** `liquidity`: 1 h change of sell-side USD, percent. */
  liquidityBadChangePct: -25,
  liquidityWarnChangePct: -10,
  /** `sell_pressure`: sells at least this many times the buys in the last hour… */
  sellPressureRatio: 3,
  /** …and at least this many sells. */
  sellPressureMinSells: 20,
  /** `holders_top10`: share of the supply in the ten largest wallets, percent. */
  top10BadPct: 70,
  top10WarnPct: 40,
  /** `trust_score`: GeckoTerminal score, 0..100. */
  trustBad: 30,
  trustWarn: 50,
  /** `dev_holding`: creator's share of the supply, percent. */
  devHoldingWarnPct: 10,
} as const

/** Token security facts from E4, parsed. */
export type TokenSecurity = {
  top10Pct: number | null
  /** E4 says `"no"` when the authority is revoked; anything else means someone still holds it. */
  mintAuthority: string | null
  freezeAuthority: string | null
  isHoneypot: boolean | 'unknown' | null
  trustScore: number | null
  devHoldingPct: number | null
}

export type SignalInput = {
  /** Sell-side USD of the tracked pools; null when the pools could not be loaded. */
  sellSideUsd: number | null
  change1hPct: number | null
  change24hPct: number | null
  /** Last hour over the tracked pools; null when unknown. */
  buysH1: number | null
  sellsH1: number | null
  netBuyVolumeH1Usd: number | null
  security: TokenSecurity | null
  /** The wallet's place among the top 40 holders, when listed. */
  rank: { rank: number; sharePct: number | null } | null
}

function liquidityTone(sellSideUsd: number, change1hPct: number | null): SignalTone {
  // Below the no-exit floor the pools cannot absorb a sell at all, whatever the trend (D-033).
  if (sellSideUsd < MIN_RESERVE_USD) return 'bad'
  if (change1hPct === null) return 'neutral'
  if (change1hPct <= SIGNAL_THRESHOLDS.liquidityBadChangePct) return 'bad'
  if (change1hPct <= SIGNAL_THRESHOLDS.liquidityWarnChangePct) return 'warn'
  return 'good'
}

function authority(id: 'mint_authority' | 'freeze_authority', value: string | null): TokenSignal | null {
  if (value === null) return null
  const enabled = value.trim().toLowerCase() !== 'no'
  return { id, tone: enabled ? 'bad' : 'good', value: null, params: { enabled } }
}

const roundOrNull = (value: number | null, round: (v: number) => number) => (value === null ? null : round(value))

/** Signals in the order the Why list shows them. Unknown facts are left out rather than guessed. */
export function buildSignals(input: SignalInput): TokenSignal[] {
  const signals: TokenSignal[] = []
  const t = SIGNAL_THRESHOLDS

  if (input.sellSideUsd !== null) {
    signals.push({
      id: 'liquidity',
      tone: liquidityTone(input.sellSideUsd, input.change1hPct),
      value: roundUsd(input.sellSideUsd),
      params: {
        sellSideUsd: roundUsd(input.sellSideUsd),
        change1hPct: roundOrNull(input.change1hPct, roundPct),
        change24hPct: roundOrNull(input.change24hPct, roundPct),
      },
    })
  }

  if (input.buysH1 !== null && input.sellsH1 !== null) {
    const pressure = input.sellsH1 >= t.sellPressureMinSells && input.sellsH1 >= t.sellPressureRatio * input.buysH1
    signals.push({
      id: 'sell_pressure',
      tone: pressure ? 'bad' : 'neutral',
      value: null,
      params: {
        sells: input.sellsH1,
        buys: input.buysH1,
        netBuyVolumeUsd: roundOrNull(input.netBuyVolumeH1Usd, roundUsd),
      },
    })
  }

  const s = input.security
  if (s?.top10Pct !== null && s?.top10Pct !== undefined) {
    const tone: SignalTone = s.top10Pct >= t.top10BadPct ? 'bad' : s.top10Pct >= t.top10WarnPct ? 'warn' : 'good'
    signals.push({ id: 'holders_top10', tone, value: roundPct(s.top10Pct), params: { top10Pct: roundPct(s.top10Pct) } })
  }

  if (input.rank) {
    signals.push({
      id: 'your_rank',
      tone: 'neutral',
      value: input.rank.rank,
      params: { rank: input.rank.rank, sharePct: roundOrNull(input.rank.sharePct, roundPct) },
    })
  }

  if (s) {
    const mint = authority('mint_authority', s.mintAuthority)
    if (mint) signals.push(mint)
    const freeze = authority('freeze_authority', s.freezeAuthority)
    if (freeze) signals.push(freeze)
    // "unknown" is hidden (DATA.md §4): saying nothing beats a false all-clear.
    if (typeof s.isHoneypot === 'boolean') {
      signals.push({
        id: 'honeypot',
        tone: s.isHoneypot ? 'bad' : 'good',
        value: null,
        params: { isHoneypot: s.isHoneypot },
      })
    }
    if (s.trustScore !== null) {
      const score = Math.round(s.trustScore)
      const tone: SignalTone = s.trustScore < t.trustBad ? 'bad' : s.trustScore < t.trustWarn ? 'warn' : 'good'
      signals.push({ id: 'trust_score', tone, value: score, params: { score } })
    }
    if (s.devHoldingPct !== null) {
      const pct = roundPct(s.devHoldingPct)
      signals.push({
        id: 'dev_holding',
        tone: s.devHoldingPct >= t.devHoldingWarnPct ? 'warn' : 'good',
        value: pct,
        params: { pct },
      })
    }
  }

  return signals
}
