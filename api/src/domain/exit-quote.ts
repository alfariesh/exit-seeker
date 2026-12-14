// Exit quotes and results (ARCHITECTURE.md §6, D-036), pure: the aggregator's order is turned into the shape the
// app shows, and every aggregator error into a code and a plain sentence. No I/O here.
import type { ExitFailure, ExitOutput, ExitQuote, ExitStatusValue } from '../contract'
import { EXIT_QUOTE_TTL_SECONDS } from '../config/constants'
import { gapPercent } from './exit-value'
import { NATIVE_SOL_MINT, USDC_MINT, WRAPPED_SOL_MINT } from './known-mints'
import { roundPctOrNull, roundUsd, roundUsdOrNull } from './money'
import { rawToDecimalString } from './token-amount'

const SOL_DECIMALS = 9
const LAMPORTS_PER_SOL = 10 ** SOL_DECIMALS

export const EXIT_OUTPUTS: Readonly<Record<ExitOutput, { mint: string; decimals: number }>> = {
  USDC: { mint: USDC_MINT, decimals: 6 },
  SOL: { mint: WRAPPED_SOL_MINT, decimals: SOL_DECIMALS },
}

/** Native SOL (as CoinGecko's balances name it) is sold as wrapped SOL; the aggregator wraps it itself. */
export function swapMintFor(mint: string): string {
  return mint === NATIVE_SOL_MINT ? WRAPPED_SOL_MINT : mint
}

/** A positive integer amount, or null. */
export function parseAmountRaw(value: string): bigint | null {
  if (!/^\d{1,30}$/.test(value)) return null
  const amount = BigInt(value)
  return amount > 0n ? amount : null
}

/** `percent` of a raw balance, rounded down to a whole raw unit (never more than is held). */
export function amountForPercent(held: bigint, percent: number): bigint {
  if (held <= 0n) return 0n
  return (held * BigInt(percent)) / 100n
}

export const SHARE_TOO_SMALL: ExitFailure = {
  code: 'amount_too_small',
  message: 'That share of this position is too small to sell. Choose a larger amount.',
}

export type BalanceCheck = 'ok' | 'nothing_held' | 'exceeds_balance'

export function checkBalance(amount: bigint, held: bigint): BalanceCheck {
  if (held <= 0n) return 'nothing_held'
  return amount > held ? 'exceeds_balance' : 'ok'
}

export function balanceFailure(check: Exclude<BalanceCheck, 'ok'>): ExitFailure {
  return check === 'nothing_held'
    ? { code: 'insufficient_balance', message: 'This wallet holds none of this token, so there is nothing to sell.' }
    : { code: 'insufficient_balance', message: 'That is more than this wallet holds. Choose a smaller amount.' }
}

/** The parts of Jupiter's /order answer that an exit uses (parsed and typed by services/jupiter.ts). */
export type JupiterOrder = {
  requestId: string
  inAmount: string
  outAmount: string
  otherAmountThreshold: string
  inUsdValue: number | null
  outUsdValue: number | null
  /** Percentage points; negative means the price moves against the seller. */
  priceImpact: number | null
  slippageBps: number
  feeBps: number
  router: string
  routePlan: { label: string; inputMint: string; outputMint: string; percent: number }[]
  taker: string | null
  gasless: boolean
  feePayments: { lamports: number; payer: string | null }[]
  transaction: string | null
  transactionVersion: number | null
  expireAt: string | null
  errorCode: number | null
}

/** Lamports of network fees (signature, priority, rent) that the seller pays. */
export function sellerNetworkLamports(order: JupiterOrder): number {
  if (order.taker === null) return 0
  return order.feePayments.reduce((sum, f) => (f.payer === order.taker ? sum + Math.max(0, f.lamports) : sum), 0)
}

/** SOL's USD price as the order itself implies it, when SOL is one side of the sale; otherwise null. */
export function solPriceFromOrder(order: JupiterOrder, inputMint: string, output: ExitOutput): number | null {
  if (output === 'SOL' && order.outUsdValue !== null) return perSol(order.outUsdValue, order.outAmount)
  if (inputMint === WRAPPED_SOL_MINT && order.inUsdValue !== null) return perSol(order.inUsdValue, order.inAmount)
  return null
}

function perSol(usd: number, lamports: string): number | null {
  const sol = Number(lamports) / LAMPORTS_PER_SOL
  return sol > 0 && Number.isFinite(usd) ? usd / sol : null
}

/** The aggregator's RFQ expiry, in Unix seconds, milliseconds or ISO text; null when unreadable. */
export function parseExpiry(value: string | null): number | null {
  if (value === null || value.trim() === '') return null
  if (/^\d+$/.test(value)) {
    const n = Number(value)
    return n < 1e12 ? n * 1000 : n
  }
  const ms = Date.parse(value)
  return Number.isFinite(ms) ? ms : null
}

export type QuoteContext = {
  mint: string
  output: ExitOutput
  inputDecimals: number
  solPriceUsd: number | null
  nowMs: number
}

/** The exit quote the app shows. Call only for an order that carries a transaction. */
export function buildExitQuote(order: JupiterOrder, transaction: string, ctx: QuoteContext): ExitQuote {
  const outDecimals = EXIT_OUTPUTS[ctx.output].decimals
  const paper = finiteOrNull(order.inUsdValue)
  const receive = finiteOrNull(order.outUsdValue)

  const lamports = sellerNetworkLamports(order)
  const networkUsd =
    lamports === 0 ? 0 : ctx.solPriceUsd === null ? null : (lamports / LAMPORTS_PER_SOL) * ctx.solPriceUsd
  const aggregatorUsd = paper === null ? null : (paper * order.feeBps) / 10_000
  const totalUsd = aggregatorUsd === null || networkUsd === null ? null : aggregatorUsd + networkUsd

  const rfqExpiry = parseExpiry(order.expireAt)
  const ttlExpiry = ctx.nowMs + EXIT_QUOTE_TTL_SECONDS * 1000
  const expiresAtMs = rfqExpiry === null ? ttlExpiry : Math.min(ttlExpiry, rfqExpiry)

  return {
    requestId: order.requestId,
    mint: ctx.mint,
    output: ctx.output,
    inAmount: decimal(order.inAmount, ctx.inputDecimals),
    inAmountRaw: order.inAmount,
    outAmount: decimal(order.outAmount, outDecimals),
    outAmountRaw: order.outAmount,
    minOutAmount: decimal(order.otherAmountThreshold, outDecimals),
    minOutAmountRaw: order.otherAmountThreshold,
    paperValueUsd: roundUsdOrNull(paper),
    receiveUsd: roundUsdOrNull(receive),
    // Jupiter's two USD figures can cross by a cent or two; "left behind" is never negative.
    gapUsd: paper === null || receive === null ? null : roundUsd(Math.max(0, paper - receive)),
    gapPct: paper === null || receive === null ? null : roundPctOrNull(gapPercent(paper, Math.min(receive, paper))),
    priceImpactPct: order.priceImpact === null ? null : roundPctOrNull(-order.priceImpact),
    slippageBps: order.slippageBps,
    fees: {
      aggregatorBps: order.feeBps,
      aggregatorUsd: roundUsdOrNull(aggregatorUsd),
      networkSol: decimal(String(lamports), SOL_DECIMALS),
      networkUsd: roundUsdOrNull(networkUsd),
      totalUsd: roundUsdOrNull(totalUsd),
      gasless: order.gasless,
    },
    router: order.router,
    route: order.routePlan,
    transaction,
    transactionVersion: order.transactionVersion === 0 ? 0 : 'legacy',
    quotedAt: new Date(ctx.nowMs).toISOString(),
    expiresAt: new Date(expiresAtMs).toISOString(),
  }
}

function finiteOrNull(value: number | null): number | null {
  return value !== null && Number.isFinite(value) ? value : null
}

function decimal(raw: string, decimals: number): string {
  // The aggregator sends integer strings; anything else is shown as unknown rather than guessed.
  return rawToDecimalString(raw, decimals) ?? '–'
}

const NO_ROUTE: ExitFailure = {
  code: 'no_route',
  message: 'No market will buy this token right now, so it cannot be sold through Exit.',
}

/** Why /order quoted a price but built no transaction. The same number means different things per router. */
export function orderFailure(router: string, errorCode: number | null): ExitFailure {
  if (router === 'jupiterz') {
    if (errorCode === 1) return balanceFailure('exceeds_balance')
    return NO_ROUTE
  }
  switch (errorCode) {
    case 1:
      return balanceFailure('exceeds_balance')
    case 2:
      return { code: 'insufficient_sol', message: 'Add a little SOL to this wallet to pay the network fee.' }
    case 3:
      return { code: 'amount_too_small', message: 'This amount is too small to sell. Try a larger amount.' }
    default:
      return NO_ROUTE
  }
}

/** A 400 from /order: no router could quote this pair at this size. */
export function noRouteFailure(): ExitFailure {
  return NO_ROUTE
}

const EXPIRED: ExitFailure = {
  code: 'quote_expired',
  message: 'The quote expired before the sale went through. Nothing was sold. Get a new quote and try again.',
}
const NOT_LANDED: ExitFailure = {
  code: 'not_landed',
  message: 'The network did not take the sale in time. Nothing was sold. Try again.',
}
const REJECTED_TX: ExitFailure = {
  code: 'invalid_transaction',
  message: 'The signed sale was not accepted. Get a new quote and sign again.',
}

/** The /execute result code (0 is success) as a failure the app can show. */
export function executeFailure(code: number | null, error: string | null): ExitFailure {
  switch (code) {
    case -1:
    case -1004:
    case -1005:
    case -2003:
      return EXPIRED
    case -2:
    case -3:
    case -1002:
    case -1003:
    case -2002:
      return REJECTED_TX
    case -1000:
    case -2000:
      return NOT_LANDED
    case -2004:
      return { code: 'swap_rejected', message: 'The market maker turned the sale down. Nothing was sold. Try again.' }
    default:
      // An on-chain failure carries the program's error text; slippage is the common one and worth naming.
      if (error && /slippage/i.test(error)) {
        return {
          code: 'price_moved',
          message: 'The price moved past the minimum you would accept, so nothing was sold. Get a new quote.',
        }
      }
      return { code: 'swap_failed', message: 'The sale failed and nothing was sold. Try again.' }
  }
}

export type SignatureStatus = { confirmationStatus: string | null; err: unknown } | null

/** One entry of getSignatureStatuses → the exit status. Success is a confirmed status with no error. */
export function exitStatusFrom(status: SignatureStatus): { status: ExitStatusValue; failure: ExitFailure | null } {
  if (status === null) return { status: 'not_found', failure: null }
  if (status.err !== null && status.err !== undefined) {
    const text = JSON.stringify(status.err)
    return { status: 'failed', failure: executeFailure(null, text) }
  }
  if (status.confirmationStatus === 'confirmed' || status.confirmationStatus === 'finalized') {
    return { status: 'confirmed', failure: null }
  }
  return { status: 'pending', failure: null }
}

/** The received amount of a confirmed sale, when the aggregator reported it in a known output token. */
export function receivedAmount(outputMint: string | null, totalOutputAmount: string | null): string | null {
  if (outputMint === null || totalOutputAmount === null) return null
  const output = Object.values(EXIT_OUTPUTS).find((o) => o.mint === outputMint)
  return output ? rawToDecimalString(totalOutputAmount, output.decimals) : null
}
