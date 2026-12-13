// Test-only wallet: a locally generated Ed25519 keypair that signs SIWS messages like a real wallet would.
import { exports } from 'cloudflare:workers'

import type { SiwsPayload } from '../src/contract'
import { encodeBase64 } from '../src/domain/base64'
import { createSiwsMessageText } from '../src/domain/siws'
import { encodeBase58 } from '../src/domain/solana-address'

export type TestWallet = { address: string; sign: (bytes: Uint8Array) => Promise<Uint8Array> }

export async function createTestWallet(): Promise<TestWallet> {
  const pair = (await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify'])) as CryptoKeyPair
  const raw = new Uint8Array((await crypto.subtle.exportKey('raw', pair.publicKey)) as ArrayBuffer)
  return {
    address: encodeBase58(raw),
    sign: async (bytes) => new Uint8Array(await crypto.subtle.sign({ name: 'Ed25519' }, pair.privateKey, bytes)),
  }
}

let ipCounter = 0
/** Each call comes from its own IP so the per-IP sign-in limit never trips across tests. */
export function freshIp(): string {
  ipCounter += 1
  return `198.51.100.${ipCounter % 250}:${ipCounter}`
}

export function post(path: string, body: unknown, headers: Record<string, string> = {}) {
  return exports.default.fetch(`https://api.test${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'cf-connecting-ip': freshIp(), ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}

export async function requestPayload(): Promise<SiwsPayload> {
  const response = await post('/v1/auth/siws/nonce', {})
  const json = (await response.json()) as { payload: SiwsPayload }
  return json.payload
}

/** What the app sends to /verify after the wallet signed `text`. */
export async function signedBody(wallet: TestWallet, payload: SiwsPayload, text?: string) {
  const message = new TextEncoder().encode(text ?? createSiwsMessageText(payload, wallet.address))
  const signature = await wallet.sign(message)
  return {
    address: wallet.address,
    signedMessage: encodeBase64(message),
    signature: encodeBase64(signature),
    nonce: payload.nonce,
  }
}
