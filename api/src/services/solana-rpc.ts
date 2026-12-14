// The upstream Solana RPC (SOLANA_RPC_URL, a Worker secret). Its URL carries the provider key, so it is never
// logged or echoed: errors name only what happened.
import { createSolanaRpcFromTransport, type RpcResponse, type RpcTransport } from '@solana/kit'
import { z } from 'zod'

import { RPC_TIMEOUT_MS } from '../config/constants'

export class SolanaRpcError extends Error {
  constructor(
    readonly kind: 'unconfigured' | 'rate_limited' | 'unavailable',
    readonly status?: number,
  ) {
    super(`solana rpc ${kind}`)
    this.name = 'SolanaRpcError'
  }
}

/** Forwards a JSON-RPC body unchanged and returns the upstream JSON text. */
export async function forwardRpc(env: Env, body: string, signal?: AbortSignal): Promise<string> {
  const url = env.SOLANA_RPC_URL
  if (typeof url !== 'string' || !url.startsWith('https://')) throw new SolanaRpcError('unconfigured')

  const timeout = AbortSignal.timeout(RPC_TIMEOUT_MS)
  let response: Response
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    })
  } catch {
    throw new SolanaRpcError('unavailable')
  }
  if (response.status === 429) throw new SolanaRpcError('rate_limited', 429)
  if (!response.ok) throw new SolanaRpcError('unavailable', response.status)
  return response.text()
}

/** One JSON-RPC call; returns `result` parsed with `schema`. An RPC-level error is returned as `{ rpcError }`. */
export async function rpcCall<T>(
  env: Env,
  method: string,
  params: unknown[],
  schema: z.ZodType<T>,
): Promise<{ result: T } | { rpcError: { code: number; message: string } }> {
  const text = await forwardRpc(env, JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }))
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    throw new SolanaRpcError('unavailable')
  }
  const envelope = rpcEnvelopeSchema.safeParse(json)
  if (!envelope.success) throw new SolanaRpcError('unavailable')
  if (envelope.data.error) return { rpcError: envelope.data.error }
  const result = schema.safeParse(envelope.data.result)
  if (!result.success) throw new SolanaRpcError('unavailable')
  return { result: result.data }
}

const rpcEnvelopeSchema = z.object({
  result: z.unknown().optional(),
  error: z.object({ code: z.number(), message: z.string() }).optional(),
})

const tokenAccountsSchema = z.object({
  value: z.array(
    z.object({
      account: z.object({
        data: z.object({
          parsed: z.object({
            info: z.object({ tokenAmount: z.object({ amount: z.string().regex(/^\d+$/), decimals: z.number() }) }),
          }),
        }),
      }),
    }),
  ),
})
const balanceSchema = z.object({ value: z.number().int().nonnegative() })

/**
 * How much of `mint` the wallet holds, in raw units, summed over its token accounts (both token programs: the
 * mint filter finds the right one). Native SOL is read with getBalance. A mint the RPC does not know is "none".
 */
export async function getHeldAmount(
  env: Env,
  owner: string,
  mint: string,
  nativeSol: boolean,
): Promise<{ amount: bigint; decimals: number | null }> {
  if (nativeSol) {
    const res = await rpcCall(env, 'getBalance', [owner, { commitment: 'confirmed' }], balanceSchema)
    if ('rpcError' in res) throw new SolanaRpcError('unavailable')
    return { amount: BigInt(res.result.value), decimals: 9 }
  }
  const res = await rpcCall(
    env,
    'getTokenAccountsByOwner',
    [owner, { mint }, { encoding: 'jsonParsed', commitment: 'confirmed' }],
    tokenAccountsSchema,
  )
  // "Invalid param: could not find mint" (-32602): not a token mint on chain, so the wallet cannot hold it.
  // Other -32602 answers (a provider refusing the query) are failures, not an empty wallet.
  if ('rpcError' in res) {
    if (res.rpcError.code === -32602 && /could not find mint/i.test(res.rpcError.message)) {
      return { amount: 0n, decimals: null }
    }
    throw new SolanaRpcError('unavailable')
  }
  let amount = 0n
  let decimals: number | null = null
  for (const entry of res.result.value) {
    amount += BigInt(entry.account.data.parsed.info.tokenAmount.amount)
    decimals = entry.account.data.parsed.info.tokenAmount.decimals
  }
  return { amount, decimals }
}

const signatureStatusesSchema = z.object({
  value: z.array(
    z
      .object({
        confirmationStatus: z.string().nullable().optional(),
        err: z.unknown().optional(),
      })
      .nullable(),
  ),
})

/** getSignatureStatuses for one signature, searching history; null when the network has no record of it. */
export async function getSignatureStatus(
  env: Env,
  signature: string,
): Promise<{ confirmationStatus: string | null; err: unknown } | null> {
  const res = await rpcCall(
    env,
    'getSignatureStatuses',
    [[signature], { searchTransactionHistory: true }],
    signatureStatusesSchema,
  )
  if ('rpcError' in res) throw new SolanaRpcError('unavailable')
  const entry = res.result.value[0]
  if (!entry) return null
  return { confirmationStatus: entry.confirmationStatus ?? null, err: entry.err ?? null }
}

/**
 * A `@solana/kit` RPC whose every request goes through `forwardRpc`, so the Seeker packages (ARCHITECTURE.md §9)
 * read the chain with our secret URL, timeout and error mapping. A JSON-RPC error comes back as a Kit
 * `SolanaError`; a transport failure as `SolanaRpcError`.
 */
export function createKitRpc(env: Env) {
  const transport: RpcTransport = async <TResponse>({
    payload,
    signal,
  }: {
    payload: unknown
    signal?: AbortSignal
  }) => {
    const text = await forwardRpc(env, JSON.stringify(payload), signal)
    try {
      return JSON.parse(text) as RpcResponse<TResponse>
    } catch {
      throw new SolanaRpcError('unavailable')
    }
  }
  return createSolanaRpcFromTransport(transport)
}
