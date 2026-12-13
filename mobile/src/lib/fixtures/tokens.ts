import type { Grade, Holding } from '@/lib/api/contract'

import { fixtureHolding, fixtureLoadedAt } from './portfolio'

// Token detail fixtures for the app shell (Phase 1.3). The real shape is fixed in Phase 2.3, when
// `GET /tokens/:mint` joins the contract; until then these types follow DATA.md §3 (Level 1 result), §4 (door
// signals: `{ id, tone, value, params }`) and §6, and live here so they are deleted together with the fixtures.

export type SignalId =
  | 'liquidity'
  | 'sell_pressure'
  | 'holders_top10'
  | 'your_rank'
  | 'mint_authority'
  | 'freeze_authority'
  | 'honeypot'
  | 'trust_score'
  | 'dev_holding'

export type SignalTone = 'good' | 'neutral' | 'warn' | 'bad'

export type TokenSignal = {
  id: SignalId
  tone: SignalTone
  value: number | null
  params: Record<string, number | boolean | null>
}

export type TokenPool = {
  address: string
  dexName: string
  pairLabel: string
  sellSideUsd: number
  sharePct: number
}

export type TokenPnl = {
  costBasisUsd: number
  unrealizedUsd: number
  unrealizedPct: number
  realizedUsd: number
}

export type ChartRange = '24h' | '7d'
export type ChartPoint = { t: number; priceUsd: number }

export type TokenDetail = {
  mint: string
  symbol: string
  name: string
  iconUrl: string | null
  priceUsd: number | null
  change24hPct: number | null
  /** The viewed wallet's position; null when the wallet does not hold the token. */
  position: Pick<Holding, 'balance' | 'paperValueUsd' | 'exitValueUsd' | 'gapPct' | 'gapUsd'> | null
  grade: Grade
  confidence: 'high' | 'medium' | 'low' | null
  signals: TokenSignal[]
  pools: TokenPool[]
  pnl: TokenPnl | null
  chart: Record<ChartRange, ChartPoint[]>
  updatedAt: string
}

type Extra = Pick<TokenDetail, 'confidence' | 'signals' | 'pools' | 'pnl'>

const extras: Record<string, Extra> = {
  JUP: {
    confidence: 'high',
    signals: [
      { id: 'liquidity', tone: 'good', value: 18_400_000, params: { sellSideUsd: 18_400_000, change1hPct: 0.4 } },
      { id: 'sell_pressure', tone: 'neutral', value: null, params: { sells: 212, buys: 240 } },
      { id: 'holders_top10', tone: 'neutral', value: 31, params: { top10Pct: 31 } },
      { id: 'mint_authority', tone: 'good', value: null, params: { enabled: false } },
      { id: 'freeze_authority', tone: 'good', value: null, params: { enabled: false } },
      { id: 'trust_score', tone: 'good', value: 92, params: { score: 92 } },
    ],
    pools: [
      {
        address: 'JupPoolFixture11111111111111111111111111111',
        dexName: 'Orca',
        pairLabel: 'JUP / SOL',
        sellSideUsd: 9_800_000,
        sharePct: 53.3,
      },
      {
        address: 'JupPoolFixture21111111111111111111111111111',
        dexName: 'Raydium',
        pairLabel: 'JUP / USDC',
        sellSideUsd: 6_100_000,
        sharePct: 33.1,
      },
      {
        address: 'JupPoolFixture31111111111111111111111111111',
        dexName: 'Meteora',
        pairLabel: 'JUP / SOL',
        sellSideUsd: 2_500_000,
        sharePct: 13.6,
      },
    ],
    pnl: { costBasisUsd: 4630, unrealizedUsd: 590.71, unrealizedPct: 12.8, realizedUsd: 214.5 },
  },
  MOODENG: {
    confidence: 'medium',
    signals: [
      { id: 'liquidity', tone: 'bad', value: 41_200, params: { sellSideUsd: 41_200, change1hPct: -18 } },
      { id: 'sell_pressure', tone: 'bad', value: null, params: { sells: 74, buys: 12 } },
      { id: 'holders_top10', tone: 'warn', value: 61, params: { top10Pct: 61 } },
      { id: 'your_rank', tone: 'neutral', value: 37, params: { rank: 37 } },
      { id: 'mint_authority', tone: 'good', value: null, params: { enabled: false } },
      { id: 'freeze_authority', tone: 'bad', value: null, params: { enabled: true } },
      { id: 'trust_score', tone: 'warn', value: 44, params: { score: 44 } },
    ],
    pools: [
      {
        address: 'MooPoolFixture11111111111111111111111111111',
        dexName: 'PumpSwap',
        pairLabel: 'MOODENG / SOL',
        sellSideUsd: 33_900,
        sharePct: 82.3,
      },
      {
        address: 'MooPoolFixture21111111111111111111111111111',
        dexName: 'Meteora',
        pairLabel: 'MOODENG / SOL',
        sellSideUsd: 7_300,
        sharePct: 17.7,
      },
    ],
    pnl: { costBasisUsd: 5240, unrealizedUsd: -1080, unrealizedPct: -20.6, realizedUsd: 0 },
  },
  WIF: {
    confidence: 'low',
    signals: [
      { id: 'liquidity', tone: 'warn', value: 412_000, params: { sellSideUsd: 412_000, change1hPct: -11 } },
      { id: 'sell_pressure', tone: 'neutral', value: null, params: { sells: 58, buys: 49 } },
      { id: 'holders_top10', tone: 'warn', value: 42, params: { top10Pct: 42 } },
      { id: 'mint_authority', tone: 'good', value: null, params: { enabled: false } },
      { id: 'freeze_authority', tone: 'good', value: null, params: { enabled: false } },
      { id: 'dev_holding', tone: 'warn', value: 14, params: { pct: 14 } },
    ],
    pools: [
      {
        address: 'WifPoolFixture11111111111111111111111111111',
        dexName: 'Raydium',
        pairLabel: 'WIF / SOL',
        sellSideUsd: 298_000,
        sharePct: 72.3,
      },
      {
        address: 'WifPoolFixture21111111111111111111111111111',
        dexName: 'Orca',
        pairLabel: 'WIF / USDC',
        sellSideUsd: 114_000,
        sharePct: 27.7,
      },
    ],
    pnl: { costBasisUsd: 2950, unrealizedUsd: 760.92, unrealizedPct: 25.8, realizedUsd: 1320 },
  },
  SOL: {
    confidence: 'high',
    signals: [
      { id: 'liquidity', tone: 'good', value: 512_000_000, params: { sellSideUsd: 512_000_000, change1hPct: 0.1 } },
      { id: 'mint_authority', tone: 'good', value: null, params: { enabled: false } },
      { id: 'freeze_authority', tone: 'good', value: null, params: { enabled: false } },
    ],
    pools: [
      {
        address: 'SolPoolFixture11111111111111111111111111111',
        dexName: 'Orca',
        pairLabel: 'SOL / USDC',
        sellSideUsd: 301_000_000,
        sharePct: 58.8,
      },
      {
        address: 'SolPoolFixture21111111111111111111111111111',
        dexName: 'Raydium',
        pairLabel: 'SOL / USDC',
        sellSideUsd: 211_000_000,
        sharePct: 41.2,
      },
    ],
    pnl: null,
  },
  USDC: {
    confidence: 'high',
    signals: [
      { id: 'liquidity', tone: 'good', value: 301_000_000, params: { sellSideUsd: 301_000_000, change1hPct: 0 } },
      { id: 'freeze_authority', tone: 'bad', value: null, params: { enabled: true } },
    ],
    pools: [
      {
        address: 'SolPoolFixture11111111111111111111111111111',
        dexName: 'Orca',
        pairLabel: 'SOL / USDC',
        sellSideUsd: 301_000_000,
        sharePct: 100,
      },
    ],
    pnl: null,
  },
  GHOST: {
    confidence: null,
    signals: [
      { id: 'liquidity', tone: 'bad', value: 140, params: { sellSideUsd: 140, change1hPct: -96 } },
      { id: 'sell_pressure', tone: 'bad', value: null, params: { sells: 31, buys: 0 } },
      { id: 'holders_top10', tone: 'bad', value: 88, params: { top10Pct: 88 } },
      { id: 'honeypot', tone: 'bad', value: null, params: { isHoneypot: true } },
      { id: 'mint_authority', tone: 'bad', value: null, params: { enabled: true } },
      { id: 'trust_score', tone: 'bad', value: 12, params: { score: 12 } },
    ],
    pools: [
      {
        address: 'GhoPoolFixture11111111111111111111111111111',
        dexName: 'PumpSwap',
        pairLabel: 'GHOST / SOL',
        sellSideUsd: 140,
        sharePct: 100,
      },
    ],
    pnl: { costBasisUsd: 900, unrealizedUsd: -587.6, unrealizedPct: -65.3, realizedUsd: 0 },
  },
  NEWCOIN: { confidence: null, signals: [], pools: [], pnl: null },
}

const HOUR = 3_600_000

// A repeatable wavy line that ends at the token's price and moves by roughly its 24 h change. Only for drawing
// the chart block before real candles exist (Phase 2.3).
function fixtureChart(holding: Holding): Record<ChartRange, ChartPoint[]> {
  if (holding.priceUsd === null) return { '24h': [], '7d': [] }
  const end = holding.priceUsd
  const drift = (holding.change24hPct ?? 0) / 100
  const seed = holding.symbol.length * 7 + holding.decimals
  const series = (count: number, stepMs: number, scale: number): ChartPoint[] =>
    Array.from({ length: count }, (_, index) => {
      const progress = index / (count - 1)
      const wave = Math.sin(index * 0.9 + seed) * 0.018 + Math.sin(index * 0.35 + seed * 2) * 0.03
      const start = end / (1 + drift * scale)
      const base = start + (end - start) * progress
      const priceUsd = index === count - 1 ? end : base * (1 + wave * (1 - progress * 0.4))
      return { t: fixtureLoadedAt - (count - 1 - index) * stepMs, priceUsd }
    })
  return { '24h': series(48, HOUR / 2, 1), '7d': series(56, 3 * HOUR, 2.2) }
}

export function fixtureToken(mint: string): TokenDetail | undefined {
  const holding = fixtureHolding(mint)
  if (!holding) return undefined
  const extra = extras[holding.symbol] ?? extras.NEWCOIN
  return {
    mint: holding.mint,
    symbol: holding.symbol,
    name: holding.name,
    iconUrl: holding.iconUrl,
    priceUsd: holding.priceUsd,
    change24hPct: holding.change24hPct,
    position: {
      balance: holding.balance,
      paperValueUsd: holding.paperValueUsd,
      exitValueUsd: holding.exitValueUsd,
      gapPct: holding.gapPct,
      gapUsd: holding.gapUsd,
    },
    grade: holding.grade,
    ...extra,
    chart: fixtureChart(holding),
    updatedAt: new Date(fixtureLoadedAt).toISOString(),
  }
}

/** The same token with nothing known about it, for the empty state. */
export function fixtureEmptyToken(mint: string): TokenDetail | undefined {
  const token = fixtureToken(mint)
  if (!token) return undefined
  return {
    ...token,
    priceUsd: null,
    change24hPct: null,
    position: null,
    grade: 'unpriced',
    confidence: null,
    signals: [],
    pools: [],
    pnl: null,
    chart: { '24h': [], '7d': [] },
  }
}
