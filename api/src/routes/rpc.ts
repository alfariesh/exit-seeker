import { Hono } from 'hono'
import { z } from 'zod'

import { RPC_ALLOWED_METHODS, RPC_MAX_BATCH, RPC_MAX_BODY_BYTES, RPC_REQUESTS_PER_MINUTE } from '../config/constants'
import { AppError } from '../lib/errors'
import { FixedWindowLimiter } from '../lib/rate-limit'
import { forwardRpc, SolanaRpcError } from '../services/solana-rpc'

export const rpcRoutes = new Hono<{ Bindings: Env }>()

const rpcLimiter = new FixedWindowLimiter(RPC_REQUESTS_PER_MINUTE, 60_000)

// JSON-RPC 2.0 requests as @solana/kit sends them. Only the method is inspected; params pass through as given.
const rpcCallSchema = z.looseObject({
  jsonrpc: z.literal('2.0'),
  method: z.string(),
  id: z.union([z.string(), z.number(), z.null()]).optional(),
})
const rpcBodySchema = z.union([rpcCallSchema, z.array(rpcCallSchema).min(1).max(RPC_MAX_BATCH)])

// POST /v1/rpc — allowlisted Solana JSON-RPC proxy (ARCHITECTURE.md §5, §10): the Worker is not an open relay.
// A body with any method outside the allowlist is refused whole with 403.
rpcRoutes.post('/', async (c) => {
  const retryAfter = rpcLimiter.hit(c.req.header('cf-connecting-ip') ?? 'unknown', Date.now())
  if (retryAfter > 0) {
    c.header('Retry-After', String(retryAfter))
    throw new AppError(429, 'rate_limited', 'Too many requests. Try again in a minute.')
  }

  if (Number(c.req.header('content-length') ?? '0') > RPC_MAX_BODY_BYTES) {
    throw new AppError(413, 'request_too_large', 'The request is too large.')
  }
  const text = await c.req.text()
  if (new TextEncoder().encode(text).length > RPC_MAX_BODY_BYTES) {
    throw new AppError(413, 'request_too_large', 'The request is too large.')
  }
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    throw invalidRpc()
  }
  const parsed = rpcBodySchema.safeParse(json)
  if (!parsed.success) throw invalidRpc()

  const calls = Array.isArray(parsed.data) ? parsed.data : [parsed.data]
  const refused = calls.find((call) => !RPC_ALLOWED_METHODS.has(call.method))
  if (refused) {
    throw new AppError(403, 'rpc_method_not_allowed', `The method ${refused.method.slice(0, 64)} is not available.`)
  }

  try {
    const upstream = await forwardRpc(c.env, text)
    return c.body(upstream, 200, { 'content-type': 'application/json' })
  } catch (err) {
    if (!(err instanceof SolanaRpcError)) throw err
    console.error(JSON.stringify({ msg: 'rpc_upstream_error', kind: err.kind, status: err.status ?? null }))
    if (err.kind === 'rate_limited') {
      throw new AppError(503, 'upstream_busy', 'The Solana network service is busy. Try again in a moment.')
    }
    throw new AppError(502, 'upstream_error', 'The Solana network is unreachable right now. Try again soon.')
  }
})

function invalidRpc() {
  return new AppError(400, 'invalid_request', 'Expected a JSON-RPC 2.0 request.')
}
