import { describe, expect, it } from 'vitest'

import { exitQuoteSchema } from '../src/contract'
import { decodeBase64 } from '../src/domain/base64'
import {
  buildExitQuote,
  amountForPercent,
  checkBalance,
  executeFailure,
  exitStatusFrom,
  type JupiterOrder,
  orderFailure,
  parseAmountRaw,
  parseExpiry,
  receivedAmount,
  sellerNetworkLamports,
  solPriceFromOrder,
  swapMintFor,
} from '../src/domain/exit-quote'
import { NATIVE_SOL_MINT, USDC_MINT, WRAPPED_SOL_MINT } from '../src/domain/known-mints'
import { encodeBase58 } from '../src/domain/solana-address'
import { isSignedBy, parseTransaction, transactionId } from '../src/domain/transaction'
import { toJupiterOrder } from '../src/services/jupiter'
import tailOrder from './fixtures/jupiter-order-tail.json'

const TAIL = '7nutA3kwRriaeaMXqNgGBaKZFRFNPZ1c1P6QV9KAETCH'
const SAMPLE_WALLET = '6GeteZvhByTRwmK39rda8GXoPdtS3Qrq6phEhcqPrhGx'
const NOW = Date.parse('2026-12-13T10:00:00Z')

// toJupiterOrder takes the zod-parsed body; the fixture is that body as Jupiter sent it.
const order = (): JupiterOrder => toJupiterOrder(tailOrder as Parameters<typeof toJupiterOrder>[0])

describe('parseAmountRaw and checkBalance', () => {
  it('accepts positive integer strings only', () => {
    expect(parseAmountRaw('1000000000')).toBe(1_000_000_000n)
    expect(parseAmountRaw('0')).toBeNull()
    expect(parseAmountRaw('1.5')).toBeNull()
    expect(parseAmountRaw('-1')).toBeNull()
    expect(parseAmountRaw('')).toBeNull()
    expect(parseAmountRaw('1'.repeat(31))).toBeNull()
  })

  it('separates an empty wallet from an amount above the balance', () => {
    expect(checkBalance(1n, 0n)).toBe('nothing_held')
    expect(checkBalance(11n, 10n)).toBe('exceeds_balance')
    expect(checkBalance(10n, 10n)).toBe('ok')
  })

  it('takes a percent of the balance, rounded down, never more than is held', () => {
    expect(amountForPercent(1000n, 100)).toBe(1000n)
    expect(amountForPercent(1001n, 25)).toBe(250n)
    expect(amountForPercent(3n, 25)).toBe(0n)
    expect(amountForPercent(0n, 100)).toBe(0n)
    expect(amountForPercent(18_446_744_073_709_551_615n, 50)).toBe(9_223_372_036_854_775_807n)
  })

  it('sells native SOL as wrapped SOL', () => {
    expect(swapMintFor(NATIVE_SOL_MINT)).toBe(WRAPPED_SOL_MINT)
    expect(swapMintFor(TAIL)).toBe(TAIL)
  })
})

describe('buildExitQuote (real Jupiter order for 1,000 TAIL → USDC)', () => {
  const quote = buildExitQuote(order(), tailOrder.transaction, {
    mint: TAIL,
    output: 'USDC',
    inputDecimals: 6,
    solPriceUsd: 150,
    nowMs: NOW,
  })

  it('matches the contract', () => {
    expect(exitQuoteSchema.parse(quote)).toEqual(quote)
  })

  it('turns raw amounts into decimal strings without floats', () => {
    expect(quote.inAmount).toBe('1000')
    expect(quote.inAmountRaw).toBe('1000000000')
    expect(quote.outAmount).toBe('0.086774')
    expect(quote.minOutAmount).toBe('0.085906')
    expect(quote.minOutAmountRaw).toBe('85906')
  })

  it('reports paper value, what is received, the gap and the impact as a loss', () => {
    expect(quote.paperValueUsd).toBe(0.0902325)
    expect(quote.receiveUsd).toBe(0.0867564)
    expect(quote.gapUsd).toBe(0.00347611)
    expect(quote.gapPct).toBe(3.85)
    // Jupiter says -3.85 percentage points; the app shows a positive impact for a loss.
    expect(quote.priceImpactPct).toBe(3.85)
    expect(quote.slippageBps).toBe(100)
  })

  it("totals the aggregator's fee and the seller's network fees", () => {
    // 5,000 signature + 980 priority lamports, both paid by the taker.
    expect(quote.fees.networkSol).toBe('0.00000598')
    expect(quote.fees.networkUsd).toBe(0.000897)
    expect(quote.fees.aggregatorBps).toBe(10)
    expect(quote.fees.aggregatorUsd).toBe(0.0000902325)
    expect(quote.fees.totalUsd).toBe(0.000987232)
    expect(quote.fees.gasless).toBe(false)
  })

  it('keeps the route, the router and the transaction exactly as given', () => {
    expect(quote.router).toBe('metis')
    expect(quote.route.map((s) => s.label)).toEqual(['Meteora DAMM v2', 'Perps', 'Meteora DLMM'])
    expect(quote.route[0]?.inputMint).toBe(TAIL)
    expect(quote.route[2]?.outputMint).toBe(USDC_MINT)
    expect(quote.transaction).toBe(tailOrder.transaction)
    expect(quote.transactionVersion).toBe(0)
  })

  it('expires after 20 seconds, or sooner when the market maker says so', () => {
    expect(quote.quotedAt).toBe('2026-12-13T10:00:00.000Z')
    expect(quote.expiresAt).toBe('2026-12-13T10:00:20.000Z')
    const rfq = buildExitQuote({ ...order(), expireAt: String((NOW + 5_000) / 1000) }, 'tx', {
      mint: TAIL,
      output: 'USDC',
      inputDecimals: 6,
      solPriceUsd: null,
      nowMs: NOW,
    })
    expect(rfq.expiresAt).toBe('2026-12-13T10:00:05.000Z')
  })

  it('leaves the USD fee total unknown without a SOL price, but never the SOL amount', () => {
    const q = buildExitQuote(order(), 'tx', {
      mint: TAIL,
      output: 'USDC',
      inputDecimals: 6,
      solPriceUsd: null,
      nowMs: NOW,
    })
    expect(q.fees.networkSol).toBe('0.00000598')
    expect(q.fees.networkUsd).toBeNull()
    expect(q.fees.totalUsd).toBeNull()
  })

  it('counts no network fee when someone else pays it', () => {
    const gasless: JupiterOrder = {
      ...order(),
      gasless: true,
      feePayments: [{ lamports: 5000, payer: 'gasTzr94Pmp4Gf8vknQnqxeYxdgwFjbgdJa4msYRpnB' }],
    }
    expect(sellerNetworkLamports(gasless)).toBe(0)
    const q = buildExitQuote(gasless, 'tx', {
      mint: TAIL,
      output: 'USDC',
      inputDecimals: 6,
      solPriceUsd: null,
      nowMs: NOW,
    })
    expect(q.fees.networkSol).toBe('0')
    expect(q.fees.networkUsd).toBe(0)
    expect(q.fees.gasless).toBe(true)
  })

  it('leaves values unknown instead of inventing them', () => {
    const bare: JupiterOrder = { ...order(), inUsdValue: null, outUsdValue: null, priceImpact: null }
    const q = buildExitQuote(bare, 'tx', { mint: TAIL, output: 'USDC', inputDecimals: 6, solPriceUsd: 150, nowMs: NOW })
    expect(q.paperValueUsd).toBeNull()
    expect(q.gapUsd).toBeNull()
    expect(q.gapPct).toBeNull()
    expect(q.priceImpactPct).toBeNull()
    expect(q.fees.aggregatorUsd).toBeNull()
    expect(q.fees.totalUsd).toBeNull()
  })
})

describe('solPriceFromOrder and parseExpiry', () => {
  it('reads SOL’s price from the order when SOL is received', () => {
    const toSol: JupiterOrder = { ...order(), outAmount: '2000000000', outUsdValue: 300 }
    expect(solPriceFromOrder(toSol, TAIL, 'SOL')).toBe(150)
    expect(solPriceFromOrder(order(), TAIL, 'USDC')).toBeNull()
  })

  it('reads SOL’s price from the order when SOL is sold', () => {
    const fromSol: JupiterOrder = { ...order(), inAmount: '500000000', inUsdValue: 75 }
    expect(solPriceFromOrder(fromSol, WRAPPED_SOL_MINT, 'USDC')).toBe(150)
  })

  it('reads seconds, milliseconds and ISO text', () => {
    expect(parseExpiry('1797156000')).toBe(1_797_156_000_000)
    expect(parseExpiry('1797156000000')).toBe(1_797_156_000_000)
    expect(parseExpiry('2026-12-13T10:00:05Z')).toBe(NOW + 5000)
    expect(parseExpiry('soon')).toBeNull()
    expect(parseExpiry(null)).toBeNull()
  })
})

describe('orderFailure', () => {
  it.each([
    ['metis', 1, 'insufficient_balance'],
    ['dflow', 2, 'insufficient_sol'],
    ['okx', 3, 'amount_too_small'],
    ['metis', 99, 'no_route'],
    ['metis', null, 'no_route'],
    ['jupiterz', 1, 'insufficient_balance'],
    ['jupiterz', 2, 'no_route'],
    ['jupiterz', 3, 'no_route'],
  ])('%s errorCode %s → %s', (router, code, expected) => {
    expect(orderFailure(router, code).code).toBe(expected)
  })
})

describe('executeFailure', () => {
  it.each([
    [-1, 'quote_expired'],
    [-1005, 'quote_expired'],
    [-2003, 'quote_expired'],
    [-2, 'invalid_transaction'],
    [-1003, 'invalid_transaction'],
    [-1000, 'not_landed'],
    [-2000, 'not_landed'],
    [-2004, 'swap_rejected'],
    [-1001, 'swap_failed'],
  ])('code %s → %s', (code, expected) => {
    expect(executeFailure(code, null).code).toBe(expected)
  })

  it('names a slippage failure', () => {
    expect(executeFailure(-1001, 'SlippageToleranceExceeded').code).toBe('price_moved')
  })

  it('says plainly that nothing was sold', () => {
    expect(executeFailure(-1000, null).message).toMatch(/Nothing was sold/)
  })
})

describe('exitStatusFrom', () => {
  it('treats only a confirmed status without an error as success', () => {
    expect(exitStatusFrom({ confirmationStatus: 'finalized', err: null }).status).toBe('confirmed')
    expect(exitStatusFrom({ confirmationStatus: 'confirmed', err: null }).status).toBe('confirmed')
    expect(exitStatusFrom({ confirmationStatus: 'processed', err: null }).status).toBe('pending')
    expect(exitStatusFrom(null).status).toBe('not_found')
  })

  it('checks the error before the confirmation', () => {
    const failed = exitStatusFrom({ confirmationStatus: 'finalized', err: { InstructionError: [3, { Custom: 6001 }] } })
    expect(failed.status).toBe('failed')
    expect(failed.failure?.code).toBe('swap_failed')
  })
})

describe('receivedAmount', () => {
  it('formats a known output token and refuses an unknown one', () => {
    expect(receivedAmount(USDC_MINT, '2101')).toBe('0.002101')
    expect(receivedAmount(WRAPPED_SOL_MINT, '1500000000')).toBe('1.5')
    expect(receivedAmount(TAIL, '1')).toBeNull()
    expect(receivedAmount(null, '1')).toBeNull()
  })
})

describe('parseTransaction (real unsigned v0 transaction from Jupiter)', () => {
  const bytes = decodeBase64(tailOrder.transaction)

  it('reads the version, the signer and the empty signature slot', () => {
    const tx = bytes ? parseTransaction(bytes) : null
    expect(tx?.version).toBe(0)
    expect(tx?.numRequiredSignatures).toBe(1)
    expect(tx?.staticAccountKeys[0]).toBe(SAMPLE_WALLET)
    expect(tx && isSignedBy(tx, SAMPLE_WALLET)).toBe(false)
    expect(tx && transactionId(tx)).toBeNull()
  })

  it('knows the signer and the transaction id once the slot is filled', () => {
    const signed = Uint8Array.from(bytes ?? [])
    const signature = Uint8Array.from({ length: 64 }, (_, i) => i + 1)
    signed.set(signature, 1)
    const tx = parseTransaction(signed)
    expect(tx && isSignedBy(tx, SAMPLE_WALLET)).toBe(true)
    expect(tx && isSignedBy(tx, encodeBase58(new Uint8Array(32).fill(7)))).toBe(false)
    expect(tx && transactionId(tx)).toBe(encodeBase58(signature))
  })

  it('refuses truncated bytes, a missing signature list and other versions', () => {
    expect(parseTransaction((bytes ?? new Uint8Array()).slice(0, 80))).toBeNull()
    expect(parseTransaction(Uint8Array.of(0))).toBeNull()
    const v1 = Uint8Array.from(bytes ?? [])
    v1[65] = 0x81
    expect(parseTransaction(v1)).toBeNull()
  })
})
