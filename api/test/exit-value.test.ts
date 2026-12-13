import { describe, expect, it } from 'vitest'

import { ASSUMED_FEE, computeLevel0, gapPercent, level0ExitValue, MIN_RESERVE_USD } from '../src/domain/exit-value'
import { gradeForGap } from '../src/domain/grades'
import {
  isAlwaysLiquid,
  metadataMint,
  NATIVE_SOL_MINT,
  PYUSD_MINT,
  USDC_MINT,
  USDT_MINT,
  WRAPPED_SOL_MINT,
} from '../src/domain/known-mints'

const LONG_TAIL = 'AejoXuZM4ATs1bv2wk8iKiBUKNoBnxnnS4bzUDPxpump'

describe('level0ExitValue', () => {
  it('reproduces the worked example of DATA.md §3 (1WIN: V = $1,488,606, R = $334,898)', () => {
    const exit = level0ExitValue(1_488_606, 334_898)
    // DATA.md's "≈ $273,400" is the value before the assumed 0.3 % fee; with it the estimate is about $272,575.
    expect(exit / (1 - ASSUMED_FEE)).toBeCloseTo(273_395, -1)
    expect(exit).toBeCloseTo(272_575, -1)
    const gap = gapPercent(1_488_606, exit)
    expect(gap).toBeCloseTo(81.69, 2)
    expect(computeLevel0({ mint: LONG_TAIL, paperValueUsd: 1_488_606, reserveUsd: 334_898 }).grade).toBe('trapped')
  })

  it('applies V·R/(R+V) minus the fee', () => {
    expect(level0ExitValue(100, 100)).toBeCloseTo(50 * 0.997, 10)
    expect(level0ExitValue(1, 1_000_000)).toBeCloseTo((1_000_000 / 1_000_001) * 0.997, 10)
  })

  it('returns zero for a zero position', () => {
    expect(level0ExitValue(0, 1_000)).toBe(0)
  })

  it('never exceeds the paper value or the liquidity', () => {
    for (const [v, r] of [
      [10, 1e9],
      [1e9, 10],
      [5_000, 5_000],
    ] as const) {
      const exit = level0ExitValue(v, r)
      expect(exit).toBeLessThan(v)
      expect(exit).toBeLessThan(r)
    }
  })
})

describe('computeLevel0 special cases, in DATA.md order', () => {
  it('1. no price → unpriced, no exit value (even for a known mint)', () => {
    expect(computeLevel0({ mint: LONG_TAIL, paperValueUsd: null, reserveUsd: 10_000 })).toEqual({
      grade: 'unpriced',
      reason: 'unpriced',
      exitValueUsd: null,
      gapPct: null,
    })
    expect(computeLevel0({ mint: USDC_MINT, paperValueUsd: null, reserveUsd: null }).grade).toBe('unpriced')
  })

  it('2. SOL and the stablecoins → exit equals paper, liquid, whatever the reserve says', () => {
    for (const mint of [NATIVE_SOL_MINT, WRAPPED_SOL_MINT, USDC_MINT, USDT_MINT, PYUSD_MINT]) {
      expect(computeLevel0({ mint, paperValueUsd: 86_238.64, reserveUsd: 1 })).toEqual({
        grade: 'liquid',
        reason: 'known_liquid',
        exitValueUsd: 86_238.64,
        gapPct: 0,
      })
    }
  })

  it('3. reserve unknown or under $500 → no exit, exit value 0, gap 100 %', () => {
    for (const reserveUsd of [null, 0, MIN_RESERVE_USD - 0.01]) {
      expect(computeLevel0({ mint: LONG_TAIL, paperValueUsd: 250, reserveUsd })).toEqual({
        grade: 'no_exit',
        reason: 'no_liquidity',
        exitValueUsd: 0,
        gapPct: 100,
      })
    }
  })

  it('3. exactly $500 of reserve is enough to use the formula', () => {
    const result = computeLevel0({ mint: LONG_TAIL, paperValueUsd: 1, reserveUsd: MIN_RESERVE_USD })
    expect(result.reason).toBe('formula')
    expect(result.grade).toBe('liquid')
  })

  it('4. otherwise the formula, graded by the gap', () => {
    // CONCENTRIC from the e1-wallet-small fixture: $3,348.88 against $14,191.73 of token-side liquidity.
    const result = computeLevel0({ mint: LONG_TAIL, paperValueUsd: 3_348.88270915313, reserveUsd: 14_191.733 })
    expect(result.reason).toBe('formula')
    expect(result.exitValueUsd).toBeCloseTo(2_701.7, 0)
    expect(result.gapPct).toBeCloseTo(19.33, 1)
    expect(result.grade).toBe('tight')
  })

  it('a zero-value position is not given a gap', () => {
    expect(computeLevel0({ mint: LONG_TAIL, paperValueUsd: 0, reserveUsd: 10_000 })).toMatchObject({
      grade: 'liquid',
      gapPct: null,
      exitValueUsd: 0,
    })
    expect(computeLevel0({ mint: LONG_TAIL, paperValueUsd: 0, reserveUsd: null }).gapPct).toBeNull()
    expect(computeLevel0({ mint: USDC_MINT, paperValueUsd: 0, reserveUsd: null }).gapPct).toBeNull()
  })
})

describe('gradeForGap', () => {
  it('uses the bands of DATA.md §3 with the lower bound included', () => {
    expect(gradeForGap(0)).toBe('liquid')
    expect(gradeForGap(0.999)).toBe('liquid')
    expect(gradeForGap(1)).toBe('thin')
    expect(gradeForGap(4.999)).toBe('thin')
    expect(gradeForGap(5)).toBe('tight')
    expect(gradeForGap(19.999)).toBe('tight')
    expect(gradeForGap(20)).toBe('trapped')
    expect(gradeForGap(100)).toBe('trapped')
  })
})

describe('known mints', () => {
  it('knows SOL, wrapped SOL and the three stablecoins, nothing else', () => {
    expect(isAlwaysLiquid(USDT_MINT)).toBe(true)
    expect(isAlwaysLiquid(LONG_TAIL)).toBe(false)
  })

  it('looks up native SOL metadata under the wrapped SOL mint', () => {
    expect(metadataMint(NATIVE_SOL_MINT)).toBe(WRAPPED_SOL_MINT)
    expect(metadataMint(LONG_TAIL)).toBe(LONG_TAIL)
  })
})
