import { describe, expect, it } from 'vitest'

import {
  ASSUMED_FEE,
  computeLevel1,
  concentratedTokenSide,
  constantProductOut,
  MIN_RESERVE_USD,
  poolOut,
} from '../src/domain/exit-value'
import {
  MODEL_CONFIDENCE,
  modelForDex,
  modelForPool,
  PUMP_FUN_VIRTUAL_SOL,
  PUMP_FUN_VIRTUAL_TOKENS,
} from '../src/domain/dex-models'
import { isExitAsset, USDC_MINT, WRAPPED_SOL_MINT } from '../src/domain/known-mints'
import {
  isUsable,
  largestPools,
  mintFromTokenId,
  orientPool,
  type PoolSnapshot,
  type RawPool,
  sellShares,
} from '../src/domain/pools'

const TOKEN = '3yEaiiDXzAsvSkEpoksMH6UPMhoMym1bwDTfqyd4pump'
const OTHER = '3hKz68dudLPWqhnW5TVuEQ2j9PgEyGnTvJJyYJxG37fq'

function raw(overrides: Partial<RawPool> = {}): RawPool {
  return {
    address: 'Pool1111111111111111111111111111111111111111',
    name: 'BEAT / SOL',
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
    volume24hUsd: 5_000,
    buysH1: 10,
    sellsH1: 12,
    netBuyVolumeH1Usd: -50,
    priceChange24hPct: 4.2,
    ...overrides,
  }
}

function pool(overrides: Partial<RawPool> = {}): PoolSnapshot {
  const p = orientPool(raw(overrides), TOKEN)
  if (!p) throw new Error('test pool does not hold the token')
  return p
}

describe('dex models', () => {
  it('maps DEX ids to models, unknown ids to concentrated', () => {
    expect(modelForDex('pumpswap')).toBe('constant_product')
    expect(modelForDex('meteora-damm-v2')).toBe('constant_product')
    expect(modelForDex('raydium')).toBe('constant_product')
    expect(modelForDex('pump-fun')).toBe('bonding_curve')
    expect(modelForDex('orca')).toBe('concentrated')
    expect(modelForDex('raydium-clmm')).toBe('concentrated')
    expect(modelForDex('meteora')).toBe('concentrated')
    expect(modelForDex('meteora-dlmm-pro')).toBe('concentrated')
    expect(modelForDex('something-new')).toBe('concentrated')
    expect(MODEL_CONFIDENCE).toEqual({ constant_product: 'high', bonding_curve: 'medium', concentrated: 'low' })
  })

  it('uses the bonding curve only for curves quoted in SOL', () => {
    expect(modelForPool('pump-fun', WRAPPED_SOL_MINT)).toBe('bonding_curve')
    expect(modelForPool('pump-fun', OTHER)).toBe('concentrated')
    expect(modelForPool('pumpswap', USDC_MINT)).toBe('constant_product')
  })

  it('matches the price of a live pump-fun curve (HINU / SOL, 2026-12-13) with the virtual reserves', () => {
    // CoinGecko E6: base 541,317,683.013596 tokens, quote 9.19790961 SOL, price 4.773125829e-8 SOL per token.
    const spot = (9.19790961 + PUMP_FUN_VIRTUAL_SOL) / (541_317_683.013596 + PUMP_FUN_VIRTUAL_TOKENS)
    expect(spot / 4.773125829e-8).toBeCloseTo(1, 4)
    // The real balances alone would give a price about 2.8 times too low.
    expect(9.19790961 / 541_317_683.013596 / 4.773125829e-8).toBeLessThan(0.4)
  })
})

describe('orientPool', () => {
  it('keeps a pool where the token is the base side', () => {
    const p = pool()
    expect(p.tokenIsBase).toBe(true)
    expect(p.tokenBalance).toBe(1_000_000)
    expect(p.quoteBalance).toBe(100)
    expect(p.quoteMint).toBe(WRAPPED_SOL_MINT)
    expect(p.quotePriceUsd).toBe(100)
    expect(p.tokenPriceChange24hPct).toBe(4.2)
    expect(p.model).toBe('constant_product')
    expect(p.confidence).toBe('high')
  })

  it('turns a pool around where the token is the quote side', () => {
    const p = orientPool(
      raw({
        name: 'BEATDOG / BEAT',
        dexId: 'pump-fun',
        baseTokenId: `solana_${OTHER}`,
        quoteTokenId: `solana_${TOKEN}`,
        baseBalance: 671_092_619,
        quoteBalance: 943_806,
        baseLiquidityUsd: 1_000,
        quoteLiquidityUsd: 1_400,
        basePriceUsd: 0.0000013,
        quotePriceUsd: 0.0015,
      }),
      TOKEN,
    )
    expect(p).not.toBeNull()
    expect(p?.tokenIsBase).toBe(false)
    expect(p?.tokenBalance).toBe(943_806)
    expect(p?.tokenLiquidityUsd).toBe(1_400)
    expect(p?.quoteMint).toBe(OTHER)
    expect(p?.quoteBalance).toBe(671_092_619)
    expect(p?.quoteLiquidityUsd).toBe(1_000)
    expect(p?.quotePriceUsd).toBe(0.0000013)
    // A pump-fun curve quoted in another token is not the SOL curve the constants describe.
    expect(p?.model).toBe('concentrated')
    expect(p?.tokenPriceChange24hPct).toBeNull()
  })

  it('counts trades from the token’s side: a buy of the base token is a sell of the quote token', () => {
    const asBase = orientPool(raw({ buysH1: 5, sellsH1: 60, netBuyVolumeH1Usd: -9_000 }), TOKEN)
    expect(asBase).toMatchObject({ buysH1: 5, sellsH1: 60, netBuyVolumeH1Usd: -9_000 })
    const asQuote = orientPool(
      raw({
        baseTokenId: `solana_${WRAPPED_SOL_MINT}`,
        quoteTokenId: `solana_${TOKEN}`,
        buysH1: 5,
        sellsH1: 60,
        netBuyVolumeH1Usd: -9_000,
      }),
      TOKEN,
    )
    expect(asQuote).toMatchObject({ buysH1: 60, sellsH1: 5, netBuyVolumeH1Usd: 9_000 })
    const unknown = orientPool(
      raw({ baseTokenId: `solana_${WRAPPED_SOL_MINT}`, quoteTokenId: `solana_${TOKEN}`, netBuyVolumeH1Usd: null }),
      TOKEN,
    )
    expect(unknown?.netBuyVolumeH1Usd).toBeNull()
  })

  it('returns null for a pool that does not hold the token', () => {
    expect(orientPool(raw({ baseTokenId: `solana_${OTHER}` }), TOKEN)).toBeNull()
    expect(mintFromTokenId(`solana_${TOKEN}`)).toBe(TOKEN)
  })

  it('orders pools by reserve and drops unusable ones from the split', () => {
    const pools = [
      pool({ address: 'a', reserveUsd: 10 }),
      pool({ address: 'b', reserveUsd: null }),
      pool({ address: 'c', reserveUsd: 30 }),
    ]
    expect(largestPools(pools, 2).map((p) => p.address)).toEqual(['c', 'a'])
    expect(isUsable(pool({ quoteBalance: 0 }))).toBe(false)
    expect(isUsable(pool({ quotePriceUsd: null }))).toBe(false)
    const shares = sellShares([
      pool({ address: 'a', quoteLiquidityUsd: 3_000 }),
      pool({ address: 'b', quoteLiquidityUsd: 1_000 }),
      pool({ address: 'c', baseBalance: 0 }),
    ])
    expect(shares.get('a')).toBeCloseTo(0.75, 10)
    expect(shares.get('b')).toBeCloseTo(0.25, 10)
    expect(shares.has('c')).toBe(false)
  })
})

describe('pool formulas', () => {
  it('constant product: Q·x/(B+x) minus the fee', () => {
    expect(constantProductOut(1_000, 100, 1_000)).toBeCloseTo(50 * (1 - ASSUMED_FEE), 10)
    expect(constantProductOut(1_000, 100, 0)).toBe(0)
  })

  it('bonding curve: adds the virtual reserves and caps at the real SOL', () => {
    const p = pool({ dexId: 'pump-fun', baseBalance: 541_317_683, quoteBalance: 9.2 })
    expect(p.model).toBe('bonding_curve')
    const small = poolOut(p, 1_000_000)
    const expected = ((9.2 + PUMP_FUN_VIRTUAL_SOL) * 1_000_000) / (541_317_683 + PUMP_FUN_VIRTUAL_TOKENS + 1_000_000)
    expect(small).toBeCloseTo(expected * (1 - ASSUMED_FEE), 10)
    // Dumping far more than the curve holds cannot take out more SOL than is really there.
    expect(poolOut(p, 10_000_000_000)).toBe(9.2)
  })

  it('concentrated: a constant-product estimate at the pool price, capped at the quote balance', () => {
    const p = pool({ dexId: 'orca' })
    expect(poolOut(p, 1_000)).toBeCloseTo(constantProductOut(1_000_000, 100, 1_000), 10)
    expect(poolOut(p, 1e15)).toBeLessThanOrEqual(100)
  })

  it('concentrated: ignores real balances that do not match the price (live Meteora BEAT / SOL, 2026-12-13)', () => {
    // E6: 10,706,487 BEAT and 1,702.36 SOL, but BEAT trades at $0.001511 and SOL at $58.29: the balances imply
    // $0.0093 a token. Selling 11.4 M BEAT ($17,261) with the raw balances would "return" $51,063.
    const p = pool({
      dexId: 'meteora',
      baseBalance: 10_706_487.462379,
      quoteBalance: 1_702.360387507,
      quoteLiquidityUsd: 99_219.75,
      basePriceUsd: 0.001511206256,
      quotePriceUsd: 58.286187123,
    })
    expect(concentratedTokenSide(p)).toBeCloseTo((1_702.360387507 * 58.286187123) / 0.001511206256, 2)
    const outUsd = poolOut(p, 11_422_591) * 58.286187123
    expect(outUsd).toBeLessThan(11_422_591 * 0.001511206256)
    expect(outUsd).toBeCloseTo(14_659.3, 0)
  })
})

describe('computeLevel1', () => {
  it('prices one constant-product pool exactly', () => {
    // 100,000 tokens at $0.01 = $1,000 into a pool of 1,000,000 tokens and 100 SOL at $100.
    const r = computeLevel1({ mint: TOKEN, amount: 100_000, paperValueUsd: 1_000, pools: [pool()] })
    const out = ((100 * 100_000) / 1_100_000) * (1 - ASSUMED_FEE) * 100
    expect(r?.exitValueUsd).toBeCloseTo(out, 8)
    expect(r?.gapPct).toBeCloseTo(((1_000 - out) / 1_000) * 100, 8)
    expect(r?.grade).toBe('tight')
    expect(r?.method).toBe('level1')
    expect(r?.confidence).toBe('high')
  })

  it('splits the sell by sell-side USD and sums the pools', () => {
    const a = pool({ address: 'a', quoteBalance: 300, quoteLiquidityUsd: 30_000, baseBalance: 3_000_000 })
    const b = pool({ address: 'b', quoteBalance: 100, quoteLiquidityUsd: 10_000, baseBalance: 1_000_000 })
    const r = computeLevel1({ mint: TOKEN, amount: 400_000, paperValueUsd: 4_000, pools: [a, b] })
    expect(r?.pools.map((p) => p.share)).toEqual([0.75, 0.25])
    const outA = ((300 * 300_000) / 3_300_000) * (1 - ASSUMED_FEE) * 100
    const outB = ((100 * 100_000) / 1_100_000) * (1 - ASSUMED_FEE) * 100
    expect(r?.exitValueUsd).toBeCloseTo(outA + outB, 8)
  })

  it('takes the weakest model that carries at least 10 % of the sell as the confidence', () => {
    const big = pool({ address: 'a', quoteLiquidityUsd: 9_500 })
    const tiny = pool({ address: 'b', dexId: 'orca', quoteLiquidityUsd: 500 })
    expect(computeLevel1({ mint: TOKEN, amount: 10, paperValueUsd: 0.1, pools: [big, tiny] })?.confidence).toBe('high')
    const mid = pool({ address: 'c', dexId: 'pump-fun', quoteLiquidityUsd: 2_000 })
    expect(computeLevel1({ mint: TOKEN, amount: 10, paperValueUsd: 0.1, pools: [big, mid] })?.confidence).toBe('medium')
  })

  it('never reports more than the paper value', () => {
    // A pool quoting the token at twice the reference price.
    const r = computeLevel1({ mint: TOKEN, amount: 10, paperValueUsd: 0.05, pools: [pool()] })
    expect(r?.exitValueUsd).toBe(0.05)
    expect(r?.gapPct).toBe(0)
    expect(r?.grade).toBe('liquid')
  })

  it('calls pools paying out less than the floor no exit', () => {
    const p = pool({ quoteBalance: 4, quoteLiquidityUsd: 400 })
    const r = computeLevel1({ mint: TOKEN, amount: 1_000, paperValueUsd: 10, pools: [p] })
    expect(MIN_RESERVE_USD).toBe(500)
    expect(r?.grade).toBe('no_exit')
    expect(r?.method).toBe('no_liquidity')
    expect(r?.exitValueUsd).toBe(0)
    expect(r?.gapPct).toBe(100)
  })

  it('returns null when the exit pools lack numbers, so the caller falls back to Level 0', () => {
    expect(computeLevel1({ mint: TOKEN, amount: 1, paperValueUsd: 1, pools: [pool({ baseBalance: null })] })).toBeNull()
  })

  it('finds no exit when the only exit pool is known to be empty (liquidity pulled), instead of falling back', () => {
    const drained = pool({ quoteBalance: 0, quoteLiquidityUsd: 0, baseLiquidityUsd: 50_000, reserveUsd: 50_000 })
    const r = computeLevel1({ mint: TOKEN, amount: 60_000, paperValueUsd: 600, pools: [drained] })
    expect(r).toMatchObject({ grade: 'no_exit', method: 'no_liquidity', exitValueUsd: 0, gapPct: 100 })
    // One empty pool next to one with missing numbers is still unknown.
    const unknown = pool({
      address: 'Pool2222222222222222222222222222222222222222',
      quoteLiquidityUsd: null,
      quoteBalance: null,
    })
    expect(computeLevel1({ mint: TOKEN, amount: 1, paperValueUsd: 1, pools: [drained, unknown] })).toBeNull()
  })

  it('finds no exit without pools, or with pools that pay out only other long-tail tokens', () => {
    expect(computeLevel1({ mint: TOKEN, amount: 1, paperValueUsd: 1, pools: [] })?.grade).toBe('no_exit')
    // Live 2026-12-13: RentCoin's pump-fun pools are other tokens' curves quoted in Rent.
    const curve = orientPool(
      raw({ dexId: 'pump-fun', baseTokenId: `solana_${OTHER}`, quoteTokenId: `solana_${TOKEN}` }),
      TOKEN,
    )
    expect(curve && isUsable(curve)).toBe(false)
    const r = computeLevel1({ mint: TOKEN, amount: 1_000, paperValueUsd: 10, pools: curve ? [curve] : [] })
    expect(r?.grade).toBe('no_exit')
    expect(r?.method).toBe('no_liquidity')
    expect(r?.confidence).toBe('low')
  })

  it('routes the sell only through pools that pay out SOL, liquid-staked SOL or stablecoins', () => {
    const sol = pool({ address: 'sol', quoteLiquidityUsd: 1_000 })
    const meme = orientPool(
      raw({
        address: 'meme',
        baseTokenId: `solana_${OTHER}`,
        quoteTokenId: `solana_${TOKEN}`,
        baseLiquidityUsd: 9_000,
      }),
      TOKEN,
    )
    const r = computeLevel1({ mint: TOKEN, amount: 10, paperValueUsd: 0.1, pools: meme ? [sol, meme] : [sol] })
    expect(r?.pools.map((p) => [p.address, p.share])).toEqual([['sol', 1]])
    expect(isExitAsset('J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn')).toBe(true)
    expect(isExitAsset(OTHER)).toBe(false)
  })

  it('handles unpriced positions and always-liquid mints first', () => {
    expect(computeLevel1({ mint: TOKEN, amount: 1, paperValueUsd: null, pools: [pool()] })?.grade).toBe('unpriced')
    const usdc = computeLevel1({ mint: USDC_MINT, amount: 500, paperValueUsd: 500, pools: [] })
    expect(usdc?.grade).toBe('liquid')
    expect(usdc?.exitValueUsd).toBe(500)
    expect(usdc?.method).toBe('known_liquid')
  })
})
