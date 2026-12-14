import { Hono } from 'hono'

import {
  EXIT_MAX_TRANSACTION_BASE64,
  EXIT_QUOTES_PER_MINUTE,
  EXIT_STATUS_PER_MINUTE,
  EXIT_SUBMITS_PER_MINUTE,
} from '../config/constants'
import { type ExitStatus, exitQuoteRequestSchema, type ExitSubmitResponse, exitSubmitRequestSchema } from '../contract'
import { decodeBase64 } from '../domain/base64'
import {
  amountForPercent,
  balanceFailure,
  buildExitQuote,
  checkBalance,
  executeFailure,
  EXIT_OUTPUTS,
  exitStatusFrom,
  noRouteFailure,
  orderFailure,
  parseAmountRaw,
  receivedAmount,
  sellerNetworkLamports,
  SHARE_TOO_SMALL,
  solPriceFromOrder,
  swapMintFor,
} from '../domain/exit-quote'
import { NATIVE_SOL_MINT, WRAPPED_SOL_MINT } from '../domain/known-mints'
import { decodeBase58, isSolanaAddress } from '../domain/solana-address'
import { isSignedBy, parseTransaction, transactionId } from '../domain/transaction'
import { AppError } from '../lib/errors'
import { FixedWindowLimiter } from '../lib/rate-limit'
import { requireSession, type SessionVariables } from '../lib/session'
import { createCoinGeckoClient } from '../services/coingecko'
import { createJupiterClient, JupiterError } from '../services/jupiter'
import { getHeldAmount, getSignatureStatus, SolanaRpcError } from '../services/solana-rpc'
import { createTokenData } from '../services/token-data'

// Exit swaps (ARCHITECTURE.md §6, D-036). Every route is for the session wallet only; the seller is never taken
// from the request body (§10). Jupiter is reached only through services/jupiter.ts.
export const exitRoutes = new Hono<{ Bindings: Env; Variables: SessionVariables }>()

const quoteLimiter = new FixedWindowLimiter(EXIT_QUOTES_PER_MINUTE, 60_000)
const submitLimiter = new FixedWindowLimiter(EXIT_SUBMITS_PER_MINUTE, 60_000)
const statusLimiter = new FixedWindowLimiter(EXIT_STATUS_PER_MINUTE, 60_000)

function checkLimit(limiter: FixedWindowLimiter, wallet: string, setHeader: (n: string, v: string) => void): void {
  const retryAfter = limiter.hit(wallet, Date.now())
  if (retryAfter > 0) {
    setHeader('Retry-After', String(retryAfter))
    throw new AppError(429, 'rate_limited', 'Too many requests. Try again in a minute.')
  }
}

async function jsonBody(req: { json: () => Promise<unknown> }): Promise<unknown> {
  try {
    return await req.json()
  } catch {
    throw new AppError(400, 'invalid_request', 'Expected a JSON body.')
  }
}

function rpcAppError(err: unknown): unknown {
  if (!(err instanceof SolanaRpcError)) return err
  console.error(JSON.stringify({ msg: 'exit_rpc_error', kind: err.kind, status: err.status ?? null }))
  if (err.kind === 'rate_limited') {
    return new AppError(503, 'upstream_busy', 'The Solana network service is busy. Try again in a moment.')
  }
  return new AppError(502, 'upstream_error', 'The Solana network is unreachable right now. Try again soon.')
}

function jupiterAppError(err: unknown): unknown {
  if (!(err instanceof JupiterError)) return err
  if (err.kind === 'no_route') {
    const failure = noRouteFailure()
    return new AppError(422, failure.code, failure.message)
  }
  if (err.kind === 'rate_limited') {
    return new AppError(503, 'upstream_busy', 'The swap service is busy. Try again in a few seconds.')
  }
  return new AppError(502, 'upstream_error', 'The swap service is unavailable right now. Try again soon.')
}

/** SOL's price for the network fee in USD: from the order when SOL is one side, else CoinGecko (cached 60 s). */
async function solPriceUsd(env: Env, fromOrder: number | null): Promise<number | null> {
  if (fromOrder !== null) return fromOrder
  try {
    const token = await createTokenData(createCoinGeckoClient(env)).getToken(WRAPPED_SOL_MINT)
    return token.value?.priceUsd ?? null
  } catch (err) {
    // Best effort: the quote is still exact without it; only the fee's USD figure is left unknown.
    console.warn(JSON.stringify({ msg: 'sol_price_unavailable', name: err instanceof Error ? err.name : 'unknown' }))
    return null
  }
}

// POST /v1/exits/quote 🔒 — an exact quote and the unsigned transaction for selling `amountRaw` of `mint`.
// The balance is checked first, so an empty wallet gets a clear answer without a call to Jupiter.
exitRoutes.post('/quote', requireSession, async (c) => {
  const wallet = c.var.wallet
  checkLimit(quoteLimiter, wallet, (n, v) => c.header(n, v))
  const parsed = exitQuoteRequestSchema.safeParse(await jsonBody(c.req))
  if (!parsed.success) {
    throw new AppError(
      400,
      'invalid_request',
      'Expected a token address, an output (USDC or SOL) and an amount or a percent.',
    )
  }
  const { mint, output, percent } = parsed.data
  if (!isSolanaAddress(mint)) throw new AppError(400, 'invalid_mint', 'That is not a valid Solana token address.')
  const requested = parsed.data.amountRaw === undefined ? null : parseAmountRaw(parsed.data.amountRaw)
  if (percent === undefined && requested === null) {
    throw new AppError(400, 'invalid_amount', 'Choose an amount greater than zero.')
  }

  const inputMint = swapMintFor(mint)
  const outputMint = EXIT_OUTPUTS[output].mint
  if (inputMint === outputMint) {
    throw new AppError(400, 'same_asset', `This is already ${output}. Choose the other output.`)
  }

  let held
  try {
    held = await getHeldAmount(c.env, wallet, mint, mint === NATIVE_SOL_MINT)
  } catch (err) {
    throw rpcAppError(err)
  }
  // A percent is taken of what the chain says is held right now, so "100 %" sells exactly the whole position.
  const amount = percent === undefined ? (requested ?? 0n) : amountForPercent(held.amount, percent)
  const check = held.amount <= 0n ? 'nothing_held' : checkBalance(amount, held.amount)
  if (check !== 'ok' || held.decimals === null) {
    const failure = balanceFailure(check === 'ok' ? 'nothing_held' : check)
    throw new AppError(422, failure.code, failure.message)
  }
  if (amount <= 0n) throw new AppError(422, SHARE_TOO_SMALL.code, SHARE_TOO_SMALL.message)

  let order
  try {
    order = await createJupiterClient(c.env).getOrder(inputMint, outputMint, amount.toString(), wallet)
  } catch (err) {
    throw jupiterAppError(err)
  }
  if (!order.transaction) {
    console.warn(JSON.stringify({ msg: 'jupiter_order_without_tx', router: order.router, code: order.errorCode }))
    const failure = orderFailure(order.router, order.errorCode)
    throw new AppError(422, failure.code, failure.message)
  }
  // The transaction must be the session wallet's own sale before it goes back to be signed.
  const txBytes = decodeBase64(order.transaction)
  const tx = txBytes ? parseTransaction(txBytes) : null
  if (!tx || order.taker !== wallet || !tx.staticAccountKeys.slice(0, tx.numRequiredSignatures).includes(wallet)) {
    console.error(JSON.stringify({ msg: 'jupiter_order_unexpected_tx', router: order.router }))
    throw new AppError(502, 'upstream_error', 'The swap service is unavailable right now. Try again soon.')
  }

  const needsSolPrice = sellerNetworkLamports(order) > 0
  const solPrice = needsSolPrice ? await solPriceUsd(c.env, solPriceFromOrder(order, inputMint, output)) : null
  return c.json(
    buildExitQuote(order, order.transaction, {
      mint,
      output,
      inputDecimals: held.decimals,
      solPriceUsd: solPrice,
      nowMs: Date.now(),
    }),
  )
})

// POST /v1/exits/submit 🔒 — hands the signed transaction to Jupiter, which lands it. Only a transaction the
// session wallet has signed is forwarded. A failed execution is a 200 with `status: failed` and a reason.
exitRoutes.post('/submit', requireSession, async (c) => {
  const wallet = c.var.wallet
  checkLimit(submitLimiter, wallet, (n, v) => c.header(n, v))
  const parsed = exitSubmitRequestSchema.safeParse(await jsonBody(c.req))
  if (!parsed.success || parsed.data.signedTransaction.length > EXIT_MAX_TRANSACTION_BASE64) {
    throw new AppError(400, 'invalid_request', 'Expected the quote id and the signed transaction.')
  }
  const bytes = decodeBase64(parsed.data.signedTransaction)
  const tx = bytes ? parseTransaction(bytes) : null
  if (!tx) throw new AppError(400, 'invalid_transaction', 'That is not a transaction Exit can send.')
  if (!isSignedBy(tx, wallet)) {
    throw new AppError(403, 'not_signed_by_wallet', 'This transaction is not signed by the signed-in wallet.')
  }
  const knownId = transactionId(tx)

  let result
  try {
    result = await createJupiterClient(c.env).execute(parsed.data.requestId, parsed.data.signedTransaction)
  } catch (err) {
    // Jupiter may still land it: when the id is known the app polls GET /exits/:signature instead of guessing.
    // Only a 429 says for sure that nothing was accepted; an unreadable answer (a gateway's error page) does not.
    if (err instanceof JupiterError && err.kind !== 'rate_limited') {
      const body: ExitSubmitResponse = { signature: knownId, status: 'pending', receivedAmount: null, failure: null }
      return c.json(body)
    }
    throw jupiterAppError(err)
  }

  const body: ExitSubmitResponse = result.success
    ? {
        signature: result.signature ?? knownId,
        status: 'confirmed',
        receivedAmount: receivedAmount(result.outputMint, result.totalOutputAmount),
        failure: null,
      }
    : {
        signature: result.signature ?? knownId,
        status: 'failed',
        receivedAmount: null,
        failure: executeFailure(result.code, result.error),
      }
  if (!result.success) {
    console.warn(JSON.stringify({ msg: 'exit_execute_failed', code: result.code }))
  } else {
    await forgetHoldings(c.env, wallet)
  }
  return c.json(body)
})

// GET /v1/exits/:signature 🔒 — the on-chain status of a submitted exit (public chain data, read for the app).
exitRoutes.get('/:signature', requireSession, async (c) => {
  checkLimit(statusLimiter, c.var.wallet, (n, v) => c.header(n, v))
  const signature = c.req.param('signature')
  const bytes = signature.length >= 64 && signature.length <= 88 ? decodeBase58(signature) : null
  if (!bytes || bytes.length !== 64) {
    throw new AppError(400, 'invalid_signature', 'That is not a valid transaction signature.')
  }
  let status
  try {
    status = await getSignatureStatus(c.env, signature)
  } catch (err) {
    throw rpcAppError(err)
  }
  const body: ExitStatus = { signature, ...exitStatusFrom(status) }
  // A sale that landed after a `pending` submit is only seen here.
  if (body.status === 'confirmed') await forgetHoldings(c.env, c.var.wallet)
  return c.json(body)
})

// The sale is already on chain: a cache row that could not be dropped must not turn its result into an error.
// The row is only 60 s fresh, so the portfolio catches up by itself.
async function forgetHoldings(env: Env, wallet: string): Promise<void> {
  try {
    await createCoinGeckoClient(env).forgetWalletBalances(wallet)
  } catch (err) {
    console.warn(
      JSON.stringify({ msg: 'exit_forget_holdings_failed', name: err instanceof Error ? err.name : 'unknown' }),
    )
  }
}
