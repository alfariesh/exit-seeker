import { blockhash } from '@solana/kit'
import { describe, expect, it } from 'vitest'

import { exitQuoteSchema } from '@/lib/api/contract'
import { decodeExitTransaction, transactionIdOf } from './exit-transaction'
import { isRehearsalQuote, rehearsalQuote } from './rehearsal-quote'

const WALLET = 'FzMbvozjoXVS6juZNzrtc5JLSvYu33muquSfGwRXWPwo'
const base = {
  wallet: WALLET,
  mint: 'ED5nyyWEzpPPiWimP8vYm7sD7TD3LAt3Q3gRTWHzPJBY',
  output: 'USDC' as const,
  blockhash: blockhash('EkSnNWid2cvwEVnVx9aBqawnmiCNiDgp3gUdkDPTKN1N'),
  lastValidBlockHeight: 100n,
  now: Date.parse('2026-12-13T10:00:00.000Z'),
}

describe('rehearsalQuote', () => {
  it('matches the API contract and is marked as a rehearsal', () => {
    const quote = rehearsalQuote({ ...base, percent: 100, round: 0 })
    expect(exitQuoteSchema.parse(quote)).toEqual(quote)
    expect(isRehearsalQuote(quote)).toBe(true)
    expect(quote.expiresAt).toBe('2026-12-13T10:00:20.000Z')
  })

  it('builds a transaction the wallet alone must sign', () => {
    const quote = rehearsalQuote({ ...base, percent: 50, round: 1 })
    const transaction = decodeExitTransaction(quote.transaction)
    expect(Object.keys(transaction.signatures)).toEqual([WALLET])
    expect(transactionIdOf(transaction)).toBeNull()
  })

  it('changes the payout on the next round and warns only above 15 % impact', () => {
    const first = rehearsalQuote({ ...base, percent: 100, round: 0 })
    const second = rehearsalQuote({ ...base, percent: 100, round: 1 })
    expect(first.outAmountRaw).not.toBe(second.outAmountRaw)
    expect(first.priceImpactPct).toBeGreaterThan(15)
    expect(rehearsalQuote({ ...base, percent: 25, round: 0 }).priceImpactPct).toBeLessThan(15)
  })
})
