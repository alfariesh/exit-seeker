import { describe, expect, it } from 'vitest'

import { CHART_QUERIES, toChartPoints } from '../src/domain/chart'
import { liquidityChangePct } from '../src/domain/liquidity-change'
import { buildPnl } from '../src/domain/pnl'
import { WRAPPED_SOL_MINT } from '../src/domain/known-mints'
import { orientPool, type PoolSnapshot, type RawPool } from '../src/domain/pools'
import { buildSignals, SIGNAL_THRESHOLDS, type SignalInput, type TokenSecurity } from '../src/domain/signals'
import { buildTokenDetail } from '../src/domain/token-detail'

const safe: TokenSecurity = {
  top10Pct: 22.5,
  mintAuthority: 'no',
  freezeAuthority: 'no',
  isHoneypot: 'unknown',
  trustScore: 62.25,
  devHoldingPct: 0,
}

function input(overrides: Partial<SignalInput> = {}): SignalInput {
  return {
    sellSideUsd: 243_806,
    change1hPct: null,
    change24hPct: null,
    buysH1: 2_336,
    sellsH1: 2_739,
    netBuyVolumeH1Usd: -12_852.26,
    security: safe,
    rank: null,
    ...overrides,
  }
}

const byId = (signals: ReturnType<typeof buildSignals>, id: string) => signals.find((s) => s.id === id)

describe('buildSignals', () => {
  it('lists the known facts in Why-list order', () => {
    const signals = buildSignals(input({ rank: { rank: 2, sharePct: 2.97 } }))
    expect(signals.map((s) => s.id)).toEqual([
      'liquidity',
      'sell_pressure',
      'holders_top10',
      'your_rank',
      'mint_authority',
      'freeze_authority',
      'trust_score',
      'dev_holding',
    ])
    expect(byId(signals, 'your_rank')).toEqual({
      id: 'your_rank',
      tone: 'neutral',
      value: 2,
      params: { rank: 2, sharePct: 2.97 },
    })
  })

  it('grades liquidity by its 1 h change, and calls tiny liquidity bad', () => {
    const tone = (o: Partial<SignalInput>) => byId(buildSignals(input(o)), 'liquidity')?.tone
    expect(tone({ change1hPct: null })).toBe('neutral')
    expect(tone({ change1hPct: 2 })).toBe('good')
    expect(tone({ change1hPct: -9.99 })).toBe('good')
    expect(tone({ change1hPct: SIGNAL_THRESHOLDS.liquidityWarnChangePct })).toBe('warn')
    expect(tone({ change1hPct: -24.9 })).toBe('warn')
    expect(tone({ change1hPct: SIGNAL_THRESHOLDS.liquidityBadChangePct })).toBe('bad')
    expect(tone({ sellSideUsd: 140 })).toBe('bad')
    expect(byId(buildSignals(input({ change1hPct: -18.234, change24hPct: 3 })), 'liquidity')?.params).toEqual({
      sellSideUsd: 243_806,
      change1hPct: -18.23,
      change24hPct: 3,
    })
    expect(byId(buildSignals(input({ sellSideUsd: null })), 'liquidity')).toBeUndefined()
  })

  it('flags sell pressure only at three times the buys and at least 20 sells', () => {
    const tone = (buys: number, sells: number) =>
      byId(buildSignals(input({ buysH1: buys, sellsH1: sells })), 'sell_pressure')?.tone
    expect(tone(12, 74)).toBe('bad')
    expect(tone(0, 20)).toBe('bad')
    expect(tone(0, 19)).toBe('neutral')
    expect(tone(10, 29)).toBe('neutral')
    expect(tone(10, 30)).toBe('bad')
    expect(byId(buildSignals(input({ buysH1: null })), 'sell_pressure')).toBeUndefined()
  })

  it('grades holder concentration, authorities, honeypot, trust score and creator holding', () => {
    const s = (o: Partial<TokenSecurity>) => buildSignals(input({ security: { ...safe, ...o } }))
    expect(byId(s({ top10Pct: 39.9 }), 'holders_top10')?.tone).toBe('good')
    expect(byId(s({ top10Pct: 40 }), 'holders_top10')?.tone).toBe('warn')
    expect(byId(s({ top10Pct: 70 }), 'holders_top10')?.tone).toBe('bad')

    expect(byId(s({}), 'mint_authority')).toEqual({
      id: 'mint_authority',
      tone: 'good',
      value: null,
      params: { enabled: false },
    })
    expect(byId(s({ mintAuthority: 'yes' }), 'mint_authority')?.tone).toBe('bad')
    expect(byId(s({ freezeAuthority: 'AuthorityAddr111' }), 'freeze_authority')?.params).toEqual({ enabled: true })
    expect(byId(s({ freezeAuthority: null }), 'freeze_authority')).toBeUndefined()

    expect(byId(s({ isHoneypot: 'unknown' }), 'honeypot')).toBeUndefined()
    expect(byId(s({ isHoneypot: true }), 'honeypot')?.tone).toBe('bad')
    expect(byId(s({ isHoneypot: false }), 'honeypot')?.tone).toBe('good')

    expect(byId(s({ trustScore: 29.9 }), 'trust_score')?.tone).toBe('bad')
    expect(byId(s({ trustScore: 49.9 }), 'trust_score')?.tone).toBe('warn')
    expect(byId(s({ trustScore: 89.61 }), 'trust_score')).toEqual({
      id: 'trust_score',
      tone: 'good',
      value: 90,
      params: { score: 90 },
    })

    expect(byId(s({ devHoldingPct: 9.99 }), 'dev_holding')?.tone).toBe('good')
    expect(byId(s({ devHoldingPct: 10 }), 'dev_holding')?.tone).toBe('warn')
    expect(byId(s({ devHoldingPct: null }), 'dev_holding')).toBeUndefined()
  })

  it('leaves out every security signal when the security facts are unavailable', () => {
    expect(buildSignals(input({ security: null })).map((s) => s.id)).toEqual(['liquidity', 'sell_pressure'])
  })
})

describe('liquidityChangePct', () => {
  const now = 1_800_000_000
  const live = new Map([
    ['a', 750],
    ['b', 250],
  ])

  it('compares now with the newest sample at or before the target time', () => {
    const history = new Map([
      [
        'a',
        [
          { ts: now - 4_000, quoteUsd: 900 },
          { ts: now - 3_700, quoteUsd: 1_000 },
          { ts: now - 1_000, quoteUsd: 800 },
        ],
      ],
      ['b', [{ ts: now - 7_200, quoteUsd: 250 }]],
    ])
    // 1 h ago: a = 1,000 (carried forward from 3,700 s ago), b = 250 → 1,250 then, 1,000 now.
    expect(liquidityChangePct(live, history, now, 3_600)).toBeCloseTo(-20, 10)
  })

  it('is null without history old enough, and ignores pools without samples', () => {
    expect(liquidityChangePct(live, new Map(), now, 3_600)).toBeNull()
    expect(liquidityChangePct(live, new Map([['a', [{ ts: now - 60, quoteUsd: 700 }]]]), now, 3_600)).toBeNull()
    const onlyA = new Map([['a', [{ ts: now - 4_000, quoteUsd: 500 }]]])
    expect(liquidityChangePct(live, onlyA, now, 3_600)).toBeCloseTo(50, 10)
    expect(liquidityChangePct(live, new Map([['a', [{ ts: now - 4_000, quoteUsd: 0 }]]]), now, 3_600)).toBeNull()
  })
})

describe('buildPnl', () => {
  it('derives the cost of what is still held and the unrealized percent', () => {
    const pnl = buildPnl(
      {
        mint: 'x',
        realizedUsd: 250_779.646,
        unrealizedUsd: -8_508.549,
        averageBuyPriceUsd: 0.039494322,
        buyCount: 171,
        sellCount: 215,
      },
      436_688.318,
    )
    expect(pnl).toEqual({
      realizedUsd: 250_779.65,
      unrealizedUsd: -8_508.55,
      unrealizedPct: expect.closeTo(-49.33, 2),
      costBasisUsd: 17_246.71,
      averageBuyPriceUsd: 0.0394943,
      buyCount: 171,
      sellCount: 215,
    })
  })

  it('tolerates missing records and fields', () => {
    expect(buildPnl(null, 5)).toBeNull()
    expect(
      buildPnl(
        { mint: 'x', realizedUsd: 1, unrealizedUsd: null, averageBuyPriceUsd: null, buyCount: null, sellCount: null },
        null,
      ),
    ).toEqual({
      realizedUsd: 1,
      unrealizedUsd: null,
      unrealizedPct: null,
      costBasisUsd: null,
      averageBuyPriceUsd: null,
      buyCount: null,
      sellCount: null,
    })
  })
})

describe('chart points', () => {
  it('asks for 15-minute candles over a day and hourly candles over a week', () => {
    expect(CHART_QUERIES['24h']).toEqual({ timeframe: 'minute', aggregate: 15, limit: 96 })
    expect(CHART_QUERIES['7d']).toEqual({ timeframe: 'hour', aggregate: 1, limit: 168 })
  })

  it('turns E8 rows (newest first) into closes oldest first, dropping broken rows', () => {
    const rows = [
      [1797148800, 0.2092, 0.2092, 0.2069, 0.20698645312, 22256.7],
      [1797145200, 0.2093, 0.2112, 0.2076, 0.20927038381, 44404.7],
      [1797144300, 0.21, 0.21, 0.2093, 0, 0.003],
      [1797144000],
    ]
    expect(toChartPoints(rows)).toEqual([
      { t: 1797145200_000, priceUsd: 0.20927 },
      { t: 1797148800_000, priceUsd: 0.206986 },
    ])
  })
})

describe('the liquidity signal on token detail', () => {
  const TOKEN = '3yEaiiDXzAsvSkEpoksMH6UPMhoMym1bwDTfqyd4pump'
  const now = 1_800_000_000

  function exitPool(address: string, overrides: Partial<RawPool>): PoolSnapshot {
    const p = orientPool(
      {
        address,
        name: 'TKN / SOL',
        dexId: 'pumpswap',
        dexName: 'PumpSwap',
        baseTokenId: `solana_${TOKEN}`,
        quoteTokenId: `solana_${WRAPPED_SOL_MINT}`,
        baseBalance: 1_000_000,
        quoteBalance: 100,
        baseLiquidityUsd: 10_000,
        quoteLiquidityUsd: 10_000,
        basePriceUsd: 0.01,
        quotePriceUsd: 100,
        reserveUsd: 20_000,
        volume24hUsd: null,
        buysH1: null,
        sellsH1: null,
        netBuyVolumeH1Usd: null,
        priceChange24hPct: null,
        ...overrides,
      },
      TOKEN,
    )
    if (!p) throw new Error('test pool does not hold the token')
    return p
  }

  function liquidityOf(pools: PoolSnapshot[], history: Map<string, { ts: number; quoteUsd: number }[]>) {
    const detail = buildTokenDetail({
      mint: TOKEN,
      wallet: null,
      token: { symbol: 'TKN', name: 'Token', iconUrl: null, priceUsd: 0.01 },
      position: null,
      pools,
      security: null,
      holders: null,
      pnl: null,
      history,
      unavailable: [],
      nowMs: now * 1000,
      updatedAt: new Date(now * 1000).toISOString(),
    })
    return { detail, liquidity: detail.signals.find((s) => s.id === 'liquidity') }
  }

  it('counts a pool that was drained to nothing in the change', () => {
    const drained = exitPool('a', { quoteBalance: 0, quoteLiquidityUsd: 0 })
    const steady = exitPool('b', {})
    const history = new Map([
      ['a', [{ ts: now - 4_000, quoteUsd: 50_000 }]],
      ['b', [{ ts: now - 4_000, quoteUsd: 10_000 }]],
    ])
    const { liquidity } = liquidityOf([drained, steady], history)
    expect(liquidity?.tone).toBe('bad')
    expect(liquidity?.params).toMatchObject({ sellSideUsd: 10_000, change1hPct: -83.33 })
  })

  it('leaves liquidity unknown, not $0, when the exit pools’ numbers are missing', () => {
    const unknown = exitPool('a', { quoteBalance: null, quoteLiquidityUsd: null })
    const { detail, liquidity } = liquidityOf([unknown], new Map())
    expect(liquidity).toBeUndefined()
    expect(detail.grade).toBeNull()
    // Known to be empty is a different thing: that is no exit.
    const empty = liquidityOf([exitPool('a', { quoteBalance: 0, quoteLiquidityUsd: 0 })], new Map())
    expect(empty.detail.grade).toBe('no_exit')
    expect(empty.liquidity?.params).toMatchObject({ sellSideUsd: 0 })
  })
})
