import { describe, expect, it } from 'vitest'

import { pushBodySchema } from '../src/contract'
import { capacityFailure, MAX_ARMED_TOKENS, slotFailure, thresholdFailure } from '../src/domain/alarm-rules'
import { channelFor, dataSizeBytes, FCM_MAX_DATA_BYTES, pushData, testAlarmContent } from '../src/domain/push-payload'

const MINT_A = 'So11111111111111111111111111111111111111112'
const MINT_B = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
const MINT_C = 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB'
const MINT_D = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'

describe('thresholdFailure', () => {
  it('accepts 1 to 99 %', () => {
    expect(thresholdFailure(1)).toBeNull()
    expect(thresholdFailure(25)).toBeNull()
    expect(thresholdFailure(99)).toBeNull()
  })

  it('refuses 0, 100 and beyond', () => {
    for (const value of [0, 0.5, 100, 250, -5]) expect(thresholdFailure(value)?.code).toBe('invalid_threshold')
  })
})

describe('slotFailure — a slot is a token, not a rule', () => {
  const limit = 3

  it('lets a wallet arm tokens up to its limit', () => {
    expect(slotFailure({ walletMints: new Set(), slotLimit: limit }, MINT_A)).toBeNull()
    expect(slotFailure({ walletMints: new Set([MINT_A, MINT_B]), slotLimit: limit }, MINT_C)).toBeNull()
  })

  it('refuses a fourth token at the limit of three', () => {
    const failure = slotFailure({ walletMints: new Set([MINT_A, MINT_B, MINT_C]), slotLimit: limit }, MINT_D)
    expect(failure).toMatchObject({ status: 409, code: 'slot_limit_reached' })
    expect(failure?.message).toContain('3 tokens')
  })

  it('lets a full wallet add another rule type to a token it already watches', () => {
    expect(slotFailure({ walletMints: new Set([MINT_A, MINT_B, MINT_C]), slotLimit: limit }, MINT_B)).toBeNull()
  })

  it('gives a Seeker wallet ten', () => {
    const nine = new Set(Array.from({ length: 9 }, (_, i) => `mint-${i}`))
    expect(slotFailure({ walletMints: nine, slotLimit: 10 }, MINT_A)).toBeNull()
    expect(slotFailure({ walletMints: new Set([...nine, 'mint-9']), slotLimit: 10 }, MINT_A)?.code).toBe(
      'slot_limit_reached',
    )
  })
})

describe('capacityFailure — the 150-pool cap (D-018)', () => {
  it('is 75 tokens at two pools each', () => {
    expect(MAX_ARMED_TOKENS).toBe(75)
  })

  const full = new Set(Array.from({ length: MAX_ARMED_TOKENS }, (_, i) => `armed-${i}`))

  it('refuses a new token once 75 are armed', () => {
    expect(capacityFailure({ armedMints: full }, MINT_A)).toMatchObject({ status: 503, code: 'watch_capacity_reached' })
  })

  it('still accepts a token someone already armed: it adds no pools', () => {
    expect(capacityFailure({ armedMints: full }, 'armed-7')).toBeNull()
  })

  it('accepts below the cap', () => {
    expect(capacityFailure({ armedMints: new Set(['x']) }, MINT_A)).toBeNull()
  })
})

describe('pushData (DATA.md §7)', () => {
  const content = {
    title: 'WIF: liquidity fell 34% in 6 minutes',
    message: 'Exit value is now about $1,240 (paper $1,900).',
    body: {
      type: 'alarm' as const,
      eventId: 'evt-1',
      level: 'alarm' as const,
      mint: MINT_A,
      symbol: 'WIF',
      speech: 'Warning. Liquidity for WIF fell 34 percent in 6 minutes.',
      paperValueUsd: 1900,
      exitValueUsd: 1240,
      firedAt: '2026-12-14T03:12:09Z',
      simulated: false,
    },
  }

  it('carries the four display keys and our fields as one JSON string, all strings', () => {
    const data = pushData(content)
    expect(data).not.toBeNull()
    expect(Object.keys(data ?? {}).sort()).toEqual(['body', 'categoryId', 'channelId', 'message', 'title'])
    expect(data?.channelId).toBe('exit_alarm_v1')
    expect(data?.categoryId).toBe('exit_alarm')
    for (const value of Object.values(data ?? {})) expect(typeof value).toBe('string')
    expect(pushBodySchema.parse(JSON.parse(data?.body ?? ''))).toEqual(content.body)
  })

  it('uses the push channel for push level and sends nothing for silent', () => {
    expect(pushData({ ...content, body: { ...content.body, level: 'push' } })?.channelId).toBe('exit_push_v1')
    expect(pushData({ ...content, body: { ...content.body, level: 'silent' } })).toBeNull()
    expect(channelFor('silent')).toBeNull()
  })

  it('stays well under FCM’s 4096-byte data limit', () => {
    const data = pushData(content)
    expect(dataSizeBytes(data ?? {})).toBeLessThan(FCM_MAX_DATA_BYTES / 2)
  })
})

describe('testAlarmContent', () => {
  it('rings at alarm level and says nothing happened', () => {
    const content = testAlarmContent({ eventId: 'e', mint: null, symbol: null, firedAt: '2026-12-13T00:00:00Z' })
    expect(content.title).toBe('Test alarm')
    expect(content.message).toContain('Nothing happened')
    expect(content.body).toMatchObject({ type: 'test', level: 'alarm', mint: null, simulated: false })
    expect(pushData(content)?.channelId).toBe('exit_alarm_v1')
  })

  it('names an armed token so "Exit now" has somewhere to go', () => {
    const content = testAlarmContent({ eventId: 'e', mint: MINT_B, symbol: 'USDC', firedAt: '2026-12-13T00:00:00Z' })
    expect(content.title).toBe('Test alarm for USDC')
    expect(content.body.mint).toBe(MINT_B)
  })
})
