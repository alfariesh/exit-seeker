// The only door to Jupiter Swap API v2 (ARCHITECTURE.md §6, D-006, D-036). Keyless unless the optional
// JUPITER_API_KEY secret is set; the key travels in a header and is never logged. Answers are parsed with zod.
import { z } from 'zod'

import {
  JUPITER_BASE_URL,
  JUPITER_EXECUTE_TIMEOUT_MS,
  JUPITER_MAX_QUEUE_WAIT_MS,
  JUPITER_ORDER_TIMEOUT_MS,
  JUPITER_ORDERS_PER_MINUTE_KEYED,
  JUPITER_ORDERS_PER_MINUTE_KEYLESS,
} from '../config/constants'
import type { JupiterOrder } from '../domain/exit-quote'
import { TokenBucket } from '../lib/limiter'

export type JupiterErrorKind = 'no_route' | 'rate_limited' | 'timeout' | 'upstream' | 'invalid_response'

export class JupiterError extends Error {
  constructor(
    readonly kind: JupiterErrorKind,
    readonly status?: number,
  ) {
    super(`jupiter ${kind}`)
    this.name = 'JupiterError'
  }
}

type JupiterEnv = Env & { JUPITER_API_KEY?: string }

function apiKey(env: Env): string | null {
  const key = (env as JupiterEnv).JUPITER_API_KEY
  return typeof key === 'string' && key.trim() !== '' ? key.trim() : null
}

// One bucket per isolate for /order (the main bucket). /execute has its own, much larger bucket at Jupiter.
let bucket: { keyed: boolean; bucket: TokenBucket } | null = null

function orderBucket(keyed: boolean, now: number): TokenBucket {
  if (!bucket || bucket.keyed !== keyed) {
    const perMinute = keyed ? JUPITER_ORDERS_PER_MINUTE_KEYED : JUPITER_ORDERS_PER_MINUTE_KEYLESS
    bucket = { keyed, bucket: new TokenBucket(perMinute, now) }
  }
  return bucket.bucket
}

const numberOrNull = z
  .union([z.number(), z.string(), z.null()])
  .optional()
  .transform((v) => {
    if (v === null || v === undefined || v === '') return null
    const n = Number(v)
    return Number.isFinite(n) ? n : null
  })
const intString = z.string().regex(/^\d+$/)

const orderSchema = z.object({
  requestId: z.string().min(1),
  inAmount: intString,
  outAmount: intString,
  otherAmountThreshold: intString,
  inUsdValue: numberOrNull,
  outUsdValue: numberOrNull,
  priceImpact: numberOrNull,
  slippageBps: z.number().optional(),
  feeBps: z.number().optional(),
  router: z.string().optional(),
  routePlan: z
    .array(
      z.object({
        percent: z.number(),
        swapInfo: z.object({ label: z.string().optional(), inputMint: z.string(), outputMint: z.string() }),
      }),
    )
    .optional(),
  taker: z.string().nullable().optional(),
  gasless: z.boolean().optional(),
  signatureFeeLamports: z.number().optional(),
  signatureFeePayer: z.string().nullable().optional(),
  prioritizationFeeLamports: z.number().optional(),
  prioritizationFeePayer: z.string().nullable().optional(),
  rentFeeLamports: z.number().optional(),
  rentFeePayer: z.string().nullable().optional(),
  transaction: z.string().nullable().optional(),
  transactionVersion: z.number().nullable().optional(),
  expireAt: z.union([z.string(), z.number()]).nullable().optional(),
  errorCode: z.number().nullable().optional(),
})

export function toJupiterOrder(body: z.infer<typeof orderSchema>): JupiterOrder {
  return {
    requestId: body.requestId,
    inAmount: body.inAmount,
    outAmount: body.outAmount,
    otherAmountThreshold: body.otherAmountThreshold,
    inUsdValue: body.inUsdValue,
    outUsdValue: body.outUsdValue,
    priceImpact: body.priceImpact,
    slippageBps: body.slippageBps ?? 0,
    feeBps: body.feeBps ?? 0,
    router: body.router ?? 'unknown',
    routePlan: (body.routePlan ?? []).map((p) => ({
      label: p.swapInfo.label ?? 'Unknown market',
      inputMint: p.swapInfo.inputMint,
      outputMint: p.swapInfo.outputMint,
      percent: p.percent,
    })),
    taker: body.taker ?? null,
    gasless: body.gasless ?? false,
    feePayments: [
      { lamports: body.signatureFeeLamports ?? 0, payer: body.signatureFeePayer ?? null },
      { lamports: body.prioritizationFeeLamports ?? 0, payer: body.prioritizationFeePayer ?? null },
      { lamports: body.rentFeeLamports ?? 0, payer: body.rentFeePayer ?? null },
    ],
    transaction: body.transaction ?? null,
    transactionVersion: body.transactionVersion ?? null,
    expireAt: body.expireAt === null || body.expireAt === undefined ? null : String(body.expireAt),
    errorCode: body.errorCode ?? null,
  }
}

const executeSchema = z.object({
  status: z.string().optional(),
  signature: z.string().nullable().optional(),
  error: z.string().nullable().optional(),
  code: z.number().nullable().optional(),
  totalOutputAmount: z.string().nullable().optional(),
  swapEvents: z
    .array(z.object({ outputMint: z.string() }))
    .nullable()
    .optional(),
})

export type JupiterExecuteResult = {
  success: boolean
  signature: string | null
  code: number | null
  error: string | null
  totalOutputAmount: string | null
  outputMint: string | null
}

export type JupiterDeps = { fetch: typeof fetch; now: () => number }
const defaultDeps: JupiterDeps = { fetch: (input, init) => fetch(input, init), now: () => Date.now() }

export function createJupiterClient(env: Env, deps: JupiterDeps = defaultDeps) {
  const key = apiKey(env)
  const headers: Record<string, string> = { accept: 'application/json' }
  if (key) headers['x-api-key'] = key

  async function acquire(): Promise<void> {
    const b = orderBucket(key !== null, deps.now())
    const wait = b.take(deps.now())
    if (wait === 0) return
    if (wait > JUPITER_MAX_QUEUE_WAIT_MS) {
      b.refund()
      throw new JupiterError('rate_limited')
    }
    await new Promise((resolve) => setTimeout(resolve, wait))
  }

  /** GET /order with the seller as taker: a quote and, when the seller can make the trade, its transaction. */
  async function getOrder(inputMint: string, outputMint: string, amountRaw: string, taker: string) {
    await acquire()
    const url = new URL(`${JUPITER_BASE_URL}/order`)
    url.search = new URLSearchParams({ inputMint, outputMint, amount: amountRaw, taker }).toString()
    let res: Response
    try {
      res = await deps.fetch(url.toString(), { headers, signal: AbortSignal.timeout(JUPITER_ORDER_TIMEOUT_MS) })
    } catch (err) {
      logFailure('/order', null, err instanceof Error && err.name === 'TimeoutError' ? 'timeout' : 'network')
      throw new JupiterError(err instanceof Error && err.name === 'TimeoutError' ? 'timeout' : 'upstream')
    }
    if (res.status === 400) {
      // "Failed to get quotes", "not a valid token mint" and the like: no router can make this trade.
      logFailure('/order', 400, 'no_route')
      throw new JupiterError('no_route', 400)
    }
    if (res.status === 429) {
      logFailure('/order', 429, 'rate_limited')
      throw new JupiterError('rate_limited', 429)
    }
    if (!res.ok) {
      logFailure('/order', res.status, 'http_error')
      throw new JupiterError('upstream', res.status)
    }
    const parsed = orderSchema.safeParse(await res.json().catch(() => null))
    if (!parsed.success) {
      logFailure('/order', res.status, 'invalid_response')
      throw new JupiterError('invalid_response', res.status)
    }
    return toJupiterOrder(parsed.data)
  }

  /** POST /execute: Jupiter lands the signed transaction and waits for its confirmation. */
  async function execute(requestId: string, signedTransaction: string): Promise<JupiterExecuteResult> {
    let res: Response
    try {
      res = await deps.fetch(`${JUPITER_BASE_URL}/execute`, {
        method: 'POST',
        headers: { ...headers, 'content-type': 'application/json' },
        body: JSON.stringify({ requestId, signedTransaction }),
        signal: AbortSignal.timeout(JUPITER_EXECUTE_TIMEOUT_MS),
      })
    } catch (err) {
      const timeout = err instanceof Error && err.name === 'TimeoutError'
      logFailure('/execute', null, timeout ? 'timeout' : 'network')
      throw new JupiterError(timeout ? 'timeout' : 'upstream')
    }
    if (res.status === 429) {
      logFailure('/execute', 429, 'rate_limited')
      throw new JupiterError('rate_limited', 429)
    }
    const body = executeSchema.safeParse(await res.json().catch(() => null))
    // A 400 with a result body ("invalid signed transaction", an unknown requestId) is a failed execution.
    if (body.success && (res.ok || res.status === 400)) {
      const events = body.data.swapEvents ?? []
      return {
        success: res.ok && body.data.status === 'Success',
        signature: body.data.signature ?? null,
        code: body.data.code ?? null,
        error: body.data.error ?? null,
        totalOutputAmount: body.data.totalOutputAmount ?? null,
        outputMint: events.at(-1)?.outputMint ?? null,
      }
    }
    logFailure('/execute', res.status, body.success ? 'http_error' : 'invalid_response')
    throw new JupiterError(body.success ? 'upstream' : 'invalid_response', res.status)
  }

  return { getOrder, execute }
}

export type JupiterClient = ReturnType<typeof createJupiterClient>

function logFailure(path: string, status: number | null, outcome: string): void {
  console.warn(JSON.stringify({ msg: 'jupiter_call_failed', path, status, outcome }))
}
