import { describe, expect, it } from 'vitest'

import { roundPct, roundUsd } from '../src/domain/money'
import { decodeBase58, isSolanaAddress } from '../src/domain/solana-address'
import { rawToDecimalString } from '../src/domain/token-amount'
import { TokenBucket } from '../src/lib/limiter'
import { FixedWindowLimiter } from '../src/lib/rate-limit'
import { backoffMs, creditLevelFor } from '../src/services/coingecko'

describe('isSolanaAddress', () => {
  it('accepts wallets and mints, including the System Program id', () => {
    for (const a of [
      '87rRdssFiTJKY4MGARa4G5vQ31hmR7MxSmhzeaJ5AAxJ',
      'So11111111111111111111111111111111111111112',
      '11111111111111111111111111111111',
      'AejoXuZM4ATs1bv2wk8iKiBUKNoBnxnnS4bzUDPxpump',
    ]) {
      expect(isSolanaAddress(a)).toBe(true)
    }
  })

  it('rejects wrong characters, wrong lengths and EVM addresses', () => {
    for (const a of [
      '',
      'hello',
      '0x9642b23ed1e01df1092b92641051881a322f5d4e',
      '87rRdssFiTJKY4MGARa4G5vQ31hmR7MxSmhzeaJ5AAx0', // 0 is not base58
      '87rRdssFiTJKY4MGARa4G5vQ31hmR7MxSmhzeaJ5AAxJx', // 45 characters
      '1111111111111111111111111111111', // 31 characters
      'zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz', // decodes to 33 bytes
    ]) {
      expect(isSolanaAddress(a)).toBe(false)
    }
  })

  it('decodes base58 with leading zeros', () => {
    expect(Array.from(decodeBase58('1112') ?? [])).toEqual([0, 0, 0, 1])
    expect(decodeBase58('0OIl')).toBeNull()
  })
})

describe('rawToDecimalString', () => {
  it('places the decimal point without floating point', () => {
    expect(rawToDecimalString('29275170299041', 6)).toBe('29275170.299041')
    expect(rawToDecimalString('1', 6)).toBe('0.000001')
    expect(rawToDecimalString('1000000000', 6)).toBe('1000')
    expect(rawToDecimalString('123456789012345678901234567890', 9)).toBe('123456789012345678901.23456789')
    expect(rawToDecimalString('0', 9)).toBe('0')
    expect(rawToDecimalString('42', 0)).toBe('42')
  })

  it('refuses anything that is not an integer string', () => {
    expect(rawToDecimalString('-1', 6)).toBeNull()
    expect(rawToDecimalString('1.5', 6)).toBeNull()
    expect(rawToDecimalString('1', -1)).toBeNull()
  })
})

describe('rounding', () => {
  it('rounds money to cents at $1 and above and to 6 significant digits below', () => {
    expect(roundUsd(3348.88270915313)).toBe(3348.88)
    expect(roundUsd(1)).toBe(1)
    expect(roundUsd(0.0001143932785)).toBe(0.000114393)
    expect(roundUsd(0.9996306732)).toBe(0.999631)
    expect(roundUsd(-12.346)).toBe(-12.35)
    expect(roundUsd(-2.5049)).toBe(-2.5)
    expect(roundUsd(0)).toBe(0)
    expect(roundUsd(Number.NaN)).toBe(0)
  })

  it('rounds percentages to 2 decimals', () => {
    expect(roundPct(81.6874)).toBe(81.69)
    expect(roundPct(371.8527303408)).toBe(371.85)
    expect(roundPct(-15.1366104763211)).toBe(-15.14)
  })
})

describe('TokenBucket', () => {
  it('lets a full minute of calls through, then asks the next one to wait', () => {
    const bucket = new TokenBucket(300, 0)
    for (let i = 0; i < 300; i++) expect(bucket.take(0)).toBe(0)
    expect(bucket.take(0)).toBe(200) // one token refills every 60,000 / 300 ms
    bucket.refund()
    expect(bucket.take(200)).toBe(0)
  })
})

describe('FixedWindowLimiter', () => {
  it('counts per key and resets after the window', () => {
    const limiter = new FixedWindowLimiter(2, 60_000)
    expect(limiter.hit('a', 0)).toBe(0)
    expect(limiter.hit('a', 1)).toBe(0)
    expect(limiter.hit('a', 2)).toBe(60)
    expect(limiter.hit('b', 2)).toBe(0)
    expect(limiter.hit('a', 60_000)).toBe(0)
  })

  it('stays bounded in memory', () => {
    const limiter = new FixedWindowLimiter(1, 60_000, 3)
    for (const key of ['a', 'b', 'c', 'd', 'e']) limiter.hit(key, 0)
    expect(limiter.hit('e', 0)).toBeGreaterThan(0) // still tracked
  })
})

describe('credit guard and backoff', () => {
  it('moves from normal to reduced at 80 % and to cache-only at 95 % of 16,000', () => {
    expect(creditLevelFor(0)).toBe('normal')
    expect(creditLevelFor(12_799)).toBe('normal')
    expect(creditLevelFor(12_800)).toBe('reduced')
    expect(creditLevelFor(15_199)).toBe('reduced')
    expect(creditLevelFor(15_200)).toBe('cache_only')
  })

  it('doubles the backoff per attempt, with jitter between half and all of it', () => {
    expect(backoffMs(1, 0)).toBe(200)
    expect(backoffMs(1, 1)).toBe(400)
    expect(backoffMs(2, 1)).toBe(800)
  })
})
