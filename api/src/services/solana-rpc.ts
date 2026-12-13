// The upstream Solana RPC (SOLANA_RPC_URL, a Worker secret). Its URL carries the provider key, so it is never
// logged or echoed: errors name only what happened.
import { RPC_TIMEOUT_MS } from '../config/constants'

export class SolanaRpcError extends Error {
  constructor(readonly kind: 'unconfigured' | 'rate_limited' | 'unavailable') {
    super(`solana rpc ${kind}`)
    this.name = 'SolanaRpcError'
  }
}

/** Forwards a JSON-RPC body unchanged and returns the upstream JSON text. */
export async function forwardRpc(env: Env, body: string): Promise<string> {
  const url = env.SOLANA_RPC_URL
  if (typeof url !== 'string' || !url.startsWith('https://')) throw new SolanaRpcError('unconfigured')

  let response: Response
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
      signal: AbortSignal.timeout(RPC_TIMEOUT_MS),
    })
  } catch {
    throw new SolanaRpcError('unavailable')
  }
  if (response.status === 429) throw new SolanaRpcError('rate_limited')
  if (!response.ok) throw new SolanaRpcError('unavailable')
  return response.text()
}
