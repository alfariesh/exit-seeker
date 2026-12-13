import { getAddMemoInstruction } from '@solana-program/memo'
import {
  address,
  appendTransactionMessageInstruction,
  type Blockhash,
  compileTransaction,
  createTransactionMessage,
  getBase64EncodedWireTransaction,
  pipe,
  setTransactionMessageFeePayer,
  setTransactionMessageLifetimeUsingBlockhash,
} from '@solana/kit'

import type { ExitOutput, ExitPercent, ExitQuote } from '@/lib/api/contract'

export const REHEARSAL_PREFIX = 'rehearsal-'
export const REHEARSAL_MEMO = 'Exit rehearsal. Not a sale.'

// Sample figures for a development rehearsal (Settings → Developer). They are labelled on screen and never sent.
// Impact rises with the share sold, so 100 % shows the high-impact warning and 25 % does not.
type Sample = {
  inAmount: string
  impact: number
  out: [string, string]
  min: string
  paperUsd: number
  receiveUsd: number
  gapUsd: number
  gapPct: number
}
const SAMPLE: Record<ExitPercent, Sample> = {
  100: {
    inAmount: '1000',
    impact: 18.2,
    out: ['12.34', '12.21'],
    min: '12.15',
    paperUsd: 15,
    receiveUsd: 12.3,
    gapUsd: 2.7,
    gapPct: 18,
  },
  50: {
    inAmount: '500',
    impact: 9.1,
    out: ['6.45', '6.41'],
    min: '6.38',
    paperUsd: 7.5,
    receiveUsd: 6.43,
    gapUsd: 1.07,
    gapPct: 14.3,
  },
  25: {
    inAmount: '250',
    impact: 4.6,
    out: ['3.30', '3.29'],
    min: '3.27',
    paperUsd: 3.75,
    receiveUsd: 3.3,
    gapUsd: 0.45,
    gapPct: 12,
  },
}

export function isRehearsalQuote(quote: ExitQuote): boolean {
  return quote.requestId.startsWith(REHEARSAL_PREFIX)
}

/**
 * A rehearsal quote for `wallet`: real enough for the wallet to show and sign (a memo from the wallet, on a recent
 * blockhash), with sample numbers. `round` alternates the payout so a refresh shows the "quote changed" notice.
 */
export function rehearsalQuote({
  wallet,
  mint,
  percent,
  output,
  blockhash,
  lastValidBlockHeight,
  round,
  now,
}: {
  wallet: string
  mint: string
  percent: ExitPercent
  output: ExitOutput
  blockhash: Blockhash
  lastValidBlockHeight: bigint
  round: number
  now: number
}): ExitQuote {
  const message = pipe(
    createTransactionMessage({ version: 0 }),
    (m) => setTransactionMessageFeePayer(address(wallet), m),
    (m) => setTransactionMessageLifetimeUsingBlockhash({ blockhash, lastValidBlockHeight }, m),
    (m) => appendTransactionMessageInstruction(getAddMemoInstruction({ memo: REHEARSAL_MEMO }), m),
  )
  const sample = SAMPLE[percent]
  const outAmount = sample.out[round % 2] ?? sample.out[0]
  return {
    requestId: `${REHEARSAL_PREFIX}${round}`,
    mint,
    output,
    inAmount: sample.inAmount,
    inAmountRaw: `${sample.inAmount}000000`,
    outAmount,
    outAmountRaw: outAmount.replace('.', ''),
    minOutAmount: sample.min,
    minOutAmountRaw: sample.min.replace('.', ''),
    paperValueUsd: sample.paperUsd,
    receiveUsd: sample.receiveUsd,
    gapUsd: sample.gapUsd,
    gapPct: sample.gapPct,
    priceImpactPct: sample.impact,
    slippageBps: 50,
    fees: {
      aggregatorBps: 10,
      aggregatorUsd: 0.02,
      networkSol: '0.000005',
      networkUsd: 0.001,
      totalUsd: 0.021,
      gasless: false,
    },
    router: 'rehearsal',
    route: [{ label: 'Rehearsal pool', inputMint: mint, outputMint: output, percent: 100 }],
    transaction: getBase64EncodedWireTransaction(compileTransaction(message)),
    transactionVersion: 0,
    quotedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + 20_000).toISOString(),
  }
}
