import { env, exports } from 'cloudflare:workers'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { errorEnvelopeSchema, exitQuoteSchema, exitStatusSchema, exitSubmitResponseSchema } from '../src/contract'
import { encodeBase64 } from '../src/domain/base64'
import { USDC_MINT, WRAPPED_SOL_MINT } from '../src/domain/known-mints'
import { encodeBase58 } from '../src/domain/solana-address'
import { issueSession } from '../src/lib/session'
import insufficientOrder from './fixtures/jupiter-order-insufficient.json'
import tailOrder from './fixtures/jupiter-order-tail.json'
import { freshIp } from './siws-helpers'

// Route tests for /v1/exits with the Solana RPC, Jupiter and CoinGecko replaced by a fake `fetch`. Jupiter's
// answers are the live captures in fixtures/, re-addressed to each test's own wallet with a transaction that
// names that wallet as its signer.

const TAIL = '7nutA3kwRriaeaMXqNgGBaKZFRFNPZ1c1P6QV9KAETCH'
const SAMPLE_WALLET = '6GeteZvhByTRwmK39rda8GXoPdtS3Qrq6phEhcqPrhGx'
const randomKey = () => crypto.getRandomValues(new Uint8Array(32))
const freshAddress = () => encodeBase58(randomKey())

/** A minimal v0 transaction: `signers` must sign; `signed[i]` fills signer i's slot. */
function buildTransaction(signers: string[], signed: boolean[]): string {
  const parts: number[] = [signers.length]
  signers.forEach((_, i) => {
    const slot = signed[i] ? crypto.getRandomValues(new Uint8Array(64)) : new Uint8Array(64)
    parts.push(...slot)
  })
  parts.push(0x80, signers.length, 0, 1, signers.length + 1)
  for (const signer of signers) parts.push(...decodeAddress(signer))
  parts.push(...randomKey(), ...randomKey(), 0, 0)
  return encodeBase64(Uint8Array.from(parts))
}

function decodeAddress(address: string): Uint8Array {
  // Test addresses are made with encodeBase58(randomKey()), so keep the bytes alongside.
  const bytes = addressBytes.get(address)
  if (!bytes) throw new Error('unknown test address')
  return bytes
}
const addressBytes = new Map<string, Uint8Array>()
function newWallet(): string {
  const bytes = randomKey()
  const address = encodeBase58(bytes)
  addressBytes.set(address, bytes)
  return address
}

type Upstream = {
  heldRaw?: string | null
  rpcError?: { code: number; message: string }
  order?: (url: URL) => Response
  execute?: (body: { requestId: string; signedTransaction: string }) => Response
  signatureStatus?: unknown
}

let fetchSpy: ReturnType<typeof vi.spyOn> | undefined
let calls: string[] = []

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

function fakeUpstreams(up: Upstream) {
  calls = []
  fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = new URL(String(input instanceof Request ? input.url : input))
    if (url.hostname === 'rpc.test') {
      const call = JSON.parse(String(init?.body)) as { method: string }
      calls.push(`rpc:${call.method}`)
      if (up.rpcError) return json({ jsonrpc: '2.0', id: 1, error: up.rpcError })
      if (call.method === 'getTokenAccountsByOwner') {
        const value =
          up.heldRaw === null || up.heldRaw === undefined
            ? []
            : [{ account: { data: { parsed: { info: { tokenAmount: { amount: up.heldRaw, decimals: 6 } } } } } }]
        return json({ jsonrpc: '2.0', id: 1, result: { context: { slot: 1 }, value } })
      }
      if (call.method === 'getBalance') return json({ jsonrpc: '2.0', id: 1, result: { value: 2_000_000_000 } })
      if (call.method === 'getSignatureStatuses') {
        return json({ jsonrpc: '2.0', id: 1, result: { context: { slot: 1 }, value: [up.signatureStatus ?? null] } })
      }
    }
    if (url.hostname === 'api.jup.ag') {
      calls.push(`jupiter:${url.pathname}`)
      if (url.pathname.endsWith('/order') && up.order) return up.order(url)
      if (url.pathname.endsWith('/execute') && up.execute) return up.execute(JSON.parse(String(init?.body)))
    }
    if (url.hostname === 'pro-api.coingecko.com') {
      calls.push('coingecko')
      return json({ data: [{ attributes: { address: WRAPPED_SOL_MINT, symbol: 'SOL', price_usd: '150' } }] })
    }
    return json({ error: 'unexpected' }, 599)
  })
}

afterEach(() => {
  fetchSpy?.mockRestore()
  fetchSpy = undefined
})

/** The live TAIL order, re-addressed to `wallet` with a transaction that `wallet` must sign. */
function tailOrderFor(wallet: string) {
  const text = JSON.stringify(tailOrder).replaceAll(SAMPLE_WALLET, wallet)
  return { ...(JSON.parse(text) as typeof tailOrder), transaction: buildTransaction([wallet], [false]) }
}

async function authHeader(wallet: string) {
  const { token } = await issueSession(env, wallet, Math.floor(Date.now() / 1000))
  return { authorization: `Bearer ${token}` }
}

async function send(method: 'GET' | 'POST', path: string, wallet: string | null, body?: unknown) {
  return exports.default.fetch(`https://api.test${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      'cf-connecting-ip': freshIp(),
      ...(wallet ? await authHeader(wallet) : {}),
    },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  })
}

async function errorCode(response: Response) {
  return errorEnvelopeSchema.parse(await response.json()).error.code
}

const sellTail = (amountRaw = '1000000000', output: 'USDC' | 'SOL' = 'USDC') => ({ mint: TAIL, output, amountRaw })

describe('POST /v1/exits/quote', () => {
  it('returns the exact quote and the unsigned transaction for the session wallet', async () => {
    const wallet = newWallet()
    const order = tailOrderFor(wallet)
    let asked: URL | null = null
    fakeUpstreams({
      heldRaw: '8585997139045',
      order: (url) => {
        asked = url
        return json(order)
      },
    })
    const response = await send('POST', '/v1/exits/quote', wallet, sellTail())
    expect(response.status).toBe(200)
    const quote = exitQuoteSchema.parse(await response.json())

    expect(quote.requestId).toBe(order.requestId)
    expect(quote.inAmount).toBe('1000')
    expect(quote.outAmount).toBe('0.086774')
    expect(quote.priceImpactPct).toBe(3.85)
    expect(quote.route).toHaveLength(3)
    expect(quote.transaction).toBe(order.transaction)
    // USDC out: SOL's price for the network fee comes from CoinGecko.
    expect(quote.fees.networkUsd).toBe(0.000897)

    const params = (asked as URL | null)?.searchParams
    expect(params?.get('inputMint')).toBe(TAIL)
    expect(params?.get('outputMint')).toBe(USDC_MINT)
    expect(params?.get('amount')).toBe('1000000000')
    expect(params?.get('taker')).toBe(wallet)
    expect(calls).toEqual(['rpc:getTokenAccountsByOwner', 'jupiter:/swap/v2/order', 'coingecko'])
  })

  it('asks for wrapped SOL as the output when selling to SOL', async () => {
    const wallet = newWallet()
    let outputMint: string | null = null
    fakeUpstreams({
      heldRaw: '1000000000',
      order: (url) => {
        outputMint = url.searchParams.get('outputMint')
        return json({ ...tailOrderFor(wallet), outputMint: WRAPPED_SOL_MINT, outAmount: '600000', outUsdValue: 0.09 })
      },
    })
    const response = await send('POST', '/v1/exits/quote', wallet, sellTail('1000000000', 'SOL'))
    expect(response.status).toBe(200)
    expect(outputMint).toBe(WRAPPED_SOL_MINT)
    // SOL out: the order itself prices SOL, so CoinGecko is not asked.
    expect(calls).not.toContain('coingecko')
  })

  it('answers an empty wallet with insufficient_balance and never calls Jupiter', async () => {
    const wallet = newWallet()
    fakeUpstreams({ heldRaw: null })
    const response = await send('POST', '/v1/exits/quote', wallet, sellTail())
    expect(response.status).toBe(422)
    const body = errorEnvelopeSchema.parse(await response.json())
    expect(body.error.code).toBe('insufficient_balance')
    expect(body.error.message).toMatch(/nothing to sell/)
    expect(calls).toEqual(['rpc:getTokenAccountsByOwner'])
  })

  it('treats a mint the network does not know as not held', async () => {
    fakeUpstreams({ rpcError: { code: -32602, message: 'Invalid param: could not find mint' } })
    const response = await send('POST', '/v1/exits/quote', newWallet(), sellTail())
    expect(response.status).toBe(422)
    expect(await errorCode(response)).toBe('insufficient_balance')
  })

  it('refuses an amount above the balance', async () => {
    fakeUpstreams({ heldRaw: '999' })
    const response = await send('POST', '/v1/exits/quote', newWallet(), sellTail('1000'))
    expect(response.status).toBe(422)
    const body = errorEnvelopeSchema.parse(await response.json())
    expect(body.error.code).toBe('insufficient_balance')
    expect(body.error.message).toMatch(/more than this wallet holds/)
    expect(calls).not.toContain('jupiter:/swap/v2/order')
  })

  it("maps Jupiter's own insufficient-funds answer (live capture) to insufficient_balance", async () => {
    const wallet = newWallet()
    fakeUpstreams({ heldRaw: '1000000000', order: () => json({ ...insufficientOrder, taker: wallet }) })
    const response = await send('POST', '/v1/exits/quote', wallet, sellTail())
    expect(response.status).toBe(422)
    expect(await errorCode(response)).toBe('insufficient_balance')
  })

  it('maps missing SOL for fees to insufficient_sol', async () => {
    const wallet = newWallet()
    fakeUpstreams({ heldRaw: '1000000000', order: () => json({ ...insufficientOrder, taker: wallet, errorCode: 2 }) })
    const response = await send('POST', '/v1/exits/quote', wallet, sellTail())
    expect(await errorCode(response)).toBe('insufficient_sol')
  })

  it('maps "Failed to get quotes" (400) to no_route', async () => {
    fakeUpstreams({ heldRaw: '1000000000', order: () => json({ error: 'Failed to get quotes' }, 400) })
    const response = await send('POST', '/v1/exits/quote', newWallet(), sellTail())
    expect(response.status).toBe(422)
    expect(await errorCode(response)).toBe('no_route')
  })

  it.each([
    [429, 503, 'upstream_busy'],
    [500, 502, 'upstream_error'],
    [401, 502, 'upstream_error'],
  ])('maps a Jupiter %s to %s %s', async (upstream, status, code) => {
    fakeUpstreams({ heldRaw: '1000000000', order: () => json({ error: 'x' }, upstream) })
    const response = await send('POST', '/v1/exits/quote', newWallet(), sellTail())
    expect(response.status).toBe(status)
    expect(await errorCode(response)).toBe(code)
  })

  it('refuses a transaction that is not the session wallet’s own sale', async () => {
    const wallet = newWallet()
    const someoneElse = newWallet()
    fakeUpstreams({
      heldRaw: '1000000000',
      order: () => json({ ...tailOrderFor(wallet), transaction: buildTransaction([someoneElse], [false]) }),
    })
    const response = await send('POST', '/v1/exits/quote', wallet, sellTail())
    expect(response.status).toBe(502)
  })

  it('sells a percent of the balance the chain reports, rounded down to a whole raw unit', async () => {
    const wallet = newWallet()
    let amount: string | null = null
    fakeUpstreams({
      heldRaw: '8585997139045',
      order: (url) => {
        amount = url.searchParams.get('amount')
        return json(tailOrderFor(wallet))
      },
    })
    const response = await send('POST', '/v1/exits/quote', wallet, { mint: TAIL, output: 'USDC', percent: 25 })
    expect(response.status).toBe(200)
    expect(amount).toBe('2146499284761')
  })

  it('answers a percent of an empty wallet with insufficient_balance and never calls Jupiter', async () => {
    fakeUpstreams({ heldRaw: null })
    const response = await send('POST', '/v1/exits/quote', newWallet(), { mint: TAIL, output: 'USDC', percent: 100 })
    expect(response.status).toBe(422)
    const body = errorEnvelopeSchema.parse(await response.json())
    expect(body.error.code).toBe('insufficient_balance')
    expect(body.error.message).toMatch(/nothing to sell/)
    expect(calls).toEqual(['rpc:getTokenAccountsByOwner'])
  })

  it('refuses a share that rounds down to nothing', async () => {
    fakeUpstreams({ heldRaw: '3' })
    const response = await send('POST', '/v1/exits/quote', newWallet(), { mint: TAIL, output: 'USDC', percent: 25 })
    expect(response.status).toBe(422)
    expect(await errorCode(response)).toBe('amount_too_small')
    expect(calls).not.toContain('jupiter:/swap/v2/order')
  })

  it('needs a session', async () => {
    fakeUpstreams({})
    const response = await send('POST', '/v1/exits/quote', null, sellTail())
    expect(response.status).toBe(401)
    expect(calls).toEqual([])
  })

  it.each([
    ['no body', 'nope', 'invalid_request'],
    ['an unknown output', { mint: TAIL, output: 'BONK', amountRaw: '1' }, 'invalid_request'],
    ['a decimal amount', { mint: TAIL, output: 'USDC', amountRaw: '1.5' }, 'invalid_request'],
    ['a zero amount', { mint: TAIL, output: 'USDC', amountRaw: '0' }, 'invalid_amount'],
    ['a bad mint', { mint: 'O'.repeat(44), output: 'USDC', amountRaw: '1' }, 'invalid_mint'],
    ['USDC for USDC', { mint: USDC_MINT, output: 'USDC', amountRaw: '1' }, 'same_asset'],
    ['both an amount and a percent', { mint: TAIL, output: 'USDC', amountRaw: '1', percent: 25 }, 'invalid_request'],
    ['neither an amount nor a percent', { mint: TAIL, output: 'USDC' }, 'invalid_request'],
    ['a percent the picker does not offer', { mint: TAIL, output: 'USDC', percent: 30 }, 'invalid_request'],
  ])('refuses %s before any upstream call', async (_, body, code) => {
    fakeUpstreams({})
    const response = await send('POST', '/v1/exits/quote', newWallet(), body)
    expect(response.status).toBe(400)
    expect(await errorCode(response)).toBe(code)
    expect(calls).toEqual([])
  })
})

describe('POST /v1/exits/submit', () => {
  it('forwards a transaction the session wallet signed and reports the confirmed sale', async () => {
    const wallet = newWallet()
    const signed = buildTransaction([wallet], [true])
    let forwarded: { requestId: string; signedTransaction: string } | null = null
    fakeUpstreams({
      execute: (body) => {
        forwarded = body
        return json({
          status: 'Success',
          signature: '5'.repeat(88),
          code: 0,
          totalOutputAmount: '86700',
          swapEvents: [{ inputMint: TAIL, inputAmount: '1000000000', outputMint: USDC_MINT, outputAmount: '86700' }],
        })
      },
    })
    const response = await send('POST', '/v1/exits/submit', wallet, { requestId: 'req-1', signedTransaction: signed })
    expect(response.status).toBe(200)
    expect(exitSubmitResponseSchema.parse(await response.json())).toEqual({
      signature: '5'.repeat(88),
      status: 'confirmed',
      receivedAmount: '0.0867',
      failure: null,
    })
    expect(forwarded).toEqual({ requestId: 'req-1', signedTransaction: signed })
  })

  it('drops the cached holdings of a wallet that just sold, and keeps them after a failed sale', async () => {
    const sold = newWallet()
    const failed = newWallet()
    for (const w of [sold, failed]) {
      await env.DB.prepare("INSERT INTO cache (key, value, expires_at) VALUES (?1, '{}', 4102444800)")
        .bind(`cg:e1:${w}`)
        .run()
    }
    fakeUpstreams({
      execute: () => json({ status: 'Success', signature: '5'.repeat(88), code: 0, totalOutputAmount: '1' }),
    })
    await send('POST', '/v1/exits/submit', sold, {
      requestId: 'r',
      signedTransaction: buildTransaction([sold], [true]),
    })
    fakeUpstreams({ execute: () => json({ status: 'Failed', signature: '5'.repeat(88), code: -1006, error: 'x' }) })
    await send('POST', '/v1/exits/submit', failed, {
      requestId: 'r',
      signedTransaction: buildTransaction([failed], [true]),
    })
    const left = await env.DB.prepare('SELECT key FROM cache WHERE key IN (?1, ?2)')
      .bind(`cg:e1:${sold}`, `cg:e1:${failed}`)
      .all<{ key: string }>()
    expect(left.results.map((r) => r.key)).toEqual([`cg:e1:${failed}`])
  })

  it('reports a failed execution with its reason and signature', async () => {
    const wallet = newWallet()
    fakeUpstreams({ execute: () => json({ status: 'Failed', signature: '4'.repeat(88), code: -1005, error: 'x' }) })
    const response = await send('POST', '/v1/exits/submit', wallet, {
      requestId: 'req-2',
      signedTransaction: buildTransaction([wallet], [true]),
    })
    const body = exitSubmitResponseSchema.parse(await response.json())
    expect(body.status).toBe('failed')
    expect(body.signature).toBe('4'.repeat(88))
    expect(body.failure?.code).toBe('quote_expired')
  })

  it('reports an unknown request id (400 from Jupiter) as an expired quote', async () => {
    const wallet = newWallet()
    fakeUpstreams({ execute: () => json({ status: 'Failed', code: -1, error: 'Missing cached order' }, 400) })
    const response = await send('POST', '/v1/exits/submit', wallet, {
      requestId: 'gone',
      signedTransaction: buildTransaction([wallet], [true]),
    })
    const body = exitSubmitResponseSchema.parse(await response.json())
    expect(body.status).toBe('failed')
    expect(body.failure?.code).toBe('quote_expired')
  })

  it('answers pending with the transaction id when Jupiter does not answer', async () => {
    const wallet = newWallet()
    const signed = buildTransaction([wallet], [true])
    fakeUpstreams({ execute: () => json({ error: 'gateway' }, 504) })
    const response = await send('POST', '/v1/exits/submit', wallet, { requestId: 'r', signedTransaction: signed })
    const body = exitSubmitResponseSchema.parse(await response.json())
    expect(body.status).toBe('pending')
    expect(body.signature).toMatch(/^[1-9A-HJ-NP-Za-km-z]{64,88}$/)
  })

  it('answers pending when Jupiter answers with something unreadable after taking the transaction', async () => {
    const wallet = newWallet()
    const signed = buildTransaction([wallet], [true])
    fakeUpstreams({ execute: () => new Response('<html>504 Gateway Time-out</html>', { status: 504 }) })
    const response = await send('POST', '/v1/exits/submit', wallet, { requestId: 'r', signedTransaction: signed })
    expect(response.status).toBe(200)
    const body = exitSubmitResponseSchema.parse(await response.json())
    expect(body.status).toBe('pending')
    expect(body.signature).toMatch(/^[1-9A-HJ-NP-Za-km-z]{64,88}$/)
  })

  it('refuses a transaction without the session wallet’s signature', async () => {
    const wallet = newWallet()
    fakeUpstreams({})
    const unsigned = await send('POST', '/v1/exits/submit', wallet, {
      requestId: 'r',
      signedTransaction: buildTransaction([wallet], [false]),
    })
    expect(unsigned.status).toBe(403)
    expect(await errorCode(unsigned)).toBe('not_signed_by_wallet')

    const other = newWallet()
    const othersTx = await send('POST', '/v1/exits/submit', wallet, {
      requestId: 'r',
      signedTransaction: buildTransaction([other], [true]),
    })
    expect(othersTx.status).toBe(403)
    expect(calls).toEqual([])
  })

  it('accepts a gasless transaction where the wallet is the second signer', async () => {
    const wallet = newWallet()
    const payer = newWallet()
    fakeUpstreams({ execute: () => json({ error: 'gateway' }, 502) })
    const response = await send('POST', '/v1/exits/submit', wallet, {
      requestId: 'r',
      signedTransaction: buildTransaction([payer, wallet], [false, true]),
    })
    const body = exitSubmitResponseSchema.parse(await response.json())
    // The fee payer signs at Jupiter, so the id is not known yet.
    expect(body).toEqual({ signature: null, status: 'pending', receivedAmount: null, failure: null })
  })

  it.each([
    ['not base64', { requestId: 'r', signedTransaction: '***' }, 400],
    ['not a transaction', { requestId: 'r', signedTransaction: encodeBase64(Uint8Array.of(1, 2, 3)) }, 400],
    ['no request id', { signedTransaction: 'AA==' }, 400],
  ])('refuses %s', async (_, body, status) => {
    fakeUpstreams({})
    const response = await send('POST', '/v1/exits/submit', newWallet(), body)
    expect(response.status).toBe(status)
    expect(calls).toEqual([])
  })
})

describe('GET /v1/exits/:signature', () => {
  const signature = encodeBase58(crypto.getRandomValues(new Uint8Array(64)))

  it.each([
    [{ confirmationStatus: 'finalized', err: null }, 'confirmed'],
    [{ confirmationStatus: 'processed', err: null }, 'pending'],
    [{ confirmationStatus: 'confirmed', err: { InstructionError: [2, { Custom: 1 }] } }, 'failed'],
    [null, 'not_found'],
  ])('reads %j as %s', async (signatureStatus, expected) => {
    fakeUpstreams({ signatureStatus })
    const response = await send('GET', `/v1/exits/${signature}`, newWallet())
    expect(response.status).toBe(200)
    const body = exitStatusSchema.parse(await response.json())
    expect(body.status).toBe(expected)
    expect(body.signature).toBe(signature)
  })

  it("drops the cached holdings once the wallet's sale is confirmed on chain", async () => {
    const wallet = newWallet()
    await env.DB.prepare("INSERT INTO cache (key, value, expires_at) VALUES (?1, '{}', 4102444800)")
      .bind(`cg:e1:${wallet}`)
      .run()
    fakeUpstreams({ signatureStatus: { confirmationStatus: 'processed', err: null } })
    await send('GET', `/v1/exits/${signature}`, wallet)
    const count = async () =>
      (
        await env.DB.prepare('SELECT COUNT(*) AS n FROM cache WHERE key = ?1')
          .bind(`cg:e1:${wallet}`)
          .first<{ n: number }>()
      )?.n
    expect(await count()).toBe(1)
    fakeUpstreams({ signatureStatus: { confirmationStatus: 'confirmed', err: null } })
    await send('GET', `/v1/exits/${signature}`, wallet)
    expect(await count()).toBe(0)
  })

  it('refuses something that is not a signature', async () => {
    fakeUpstreams({})
    const response = await send('GET', `/v1/exits/${freshAddress()}`, newWallet())
    expect(response.status).toBe(400)
    expect(await errorCode(response)).toBe('invalid_signature')
  })

  it('needs a session', async () => {
    fakeUpstreams({})
    expect((await send('GET', `/v1/exits/${signature}`, null)).status).toBe(401)
  })
})

describe('balance lookup failures', () => {
  it('treats a provider refusing the query as a failure, not as an empty wallet', async () => {
    fakeUpstreams({ rpcError: { code: -32602, message: 'Indexed requests require a personal token.' } })
    const response = await send('POST', '/v1/exits/quote', newWallet(), sellTail())
    expect(response.status).toBe(502)
    expect(await errorCode(response)).toBe('upstream_error')
  })
})
