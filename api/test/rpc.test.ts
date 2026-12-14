import { afterEach, describe, expect, it, vi } from 'vitest'

import { errorEnvelopeSchema } from '../src/contract'
import { post } from './siws-helpers'

let fetchSpy: ReturnType<typeof vi.spyOn> | undefined
let upstreamCalls: { url: string; body: string }[] = []

function fakeRpc(status: number, body: unknown) {
  upstreamCalls = []
  fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    upstreamCalls.push({ url: String(input instanceof Request ? input.url : input), body: String(init?.body) })
    return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
  })
}

afterEach(() => {
  fetchSpy?.mockRestore()
  fetchSpy = undefined
})

const call = (method: string, id = 1) => ({ jsonrpc: '2.0', id, method, params: [] })

describe('POST /v1/rpc', () => {
  it('forwards an allowlisted method unchanged and returns the upstream answer', async () => {
    fakeRpc(200, { jsonrpc: '2.0', id: 1, result: { value: 42 } })
    const request = {
      jsonrpc: '2.0',
      id: 1,
      method: 'getBalance',
      params: ['87rRdssFiTJKY4MGARa4G5vQ31hmR7MxSmhzeaJ5AAxJ'],
    }
    const response = await post('/v1/rpc', request)

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ jsonrpc: '2.0', id: 1, result: { value: 42 } })
    expect(upstreamCalls).toHaveLength(1)
    expect(upstreamCalls[0]?.url).toBe('https://rpc.test/')
    expect(JSON.parse(upstreamCalls[0]?.body ?? '')).toEqual(request)
  })

  it.each([
    'getLatestBlockhash',
    'getSignatureStatuses',
    'getTokenAccountsByOwner',
    'getAccountInfo',
    'getMultipleAccounts',
    'getBalance',
  ])('allows %s', async (method) => {
    fakeRpc(200, { jsonrpc: '2.0', id: 1, result: null })
    expect((await post('/v1/rpc', call(method))).status).toBe(200)
  })

  it.each(['sendTransaction', 'requestAirdrop', 'getProgramAccounts', 'getSlot', 'GETBALANCE'])(
    'refuses %s with 403 and never calls upstream',
    async (method) => {
      fakeRpc(200, {})
      const response = await post('/v1/rpc', call(method))
      expect(response.status).toBe(403)
      expect(errorEnvelopeSchema.parse(await response.json()).error.code).toBe('rpc_method_not_allowed')
      expect(upstreamCalls).toHaveLength(0)
    },
  )

  it('refuses a whole batch when one method is not allowed', async () => {
    fakeRpc(200, [])
    const response = await post('/v1/rpc', [call('getBalance', 1), call('sendTransaction', 2)])
    expect(response.status).toBe(403)
    expect(upstreamCalls).toHaveLength(0)
  })

  it('forwards an allowed batch', async () => {
    fakeRpc(200, [{ id: 1 }, { id: 2 }])
    const response = await post('/v1/rpc', [call('getBalance', 1), call('getAccountInfo', 2)])
    expect(response.status).toBe(200)
  })

  it('counts a batch once per call against the per-minute limit', async () => {
    fakeRpc(200, [])
    const headers = { 'cf-connecting-ip': '203.0.113.77' }
    const batch = Array.from({ length: 20 }, (_, i) => call('getBalance', i))
    // 120 calls a minute: six batches of 20 pass, the seventh request is refused.
    for (let i = 0; i < 6; i++) expect((await post('/v1/rpc', batch, headers)).status).toBe(200)
    const refused = await post('/v1/rpc', call('getBalance'), headers)
    expect(refused.status).toBe(429)
    expect(refused.headers.get('retry-after')).not.toBeNull()
    expect(upstreamCalls).toHaveLength(6)
  })

  it('forwards the checked request, so a repeated "method" key cannot slip a second method past the allowlist', async () => {
    fakeRpc(200, { jsonrpc: '2.0', id: 1, result: null })
    const raw = '{"jsonrpc":"2.0","id":1,"method":"sendTransaction","method":"getBalance","params":[]}'
    expect((await post('/v1/rpc', raw)).status).toBe(200)
    expect(upstreamCalls[0]?.body).not.toContain('sendTransaction')
  })

  it.each([
    ['not JSON', 'nope'],
    ['not JSON-RPC 2.0', { jsonrpc: '1.0', method: 'getBalance' }],
    ['no method', { jsonrpc: '2.0', id: 1 }],
    ['an empty batch', []],
    ['a batch of 21', Array.from({ length: 21 }, (_, i) => call('getBalance', i))],
  ])('answers 400 for %s', async (_label, body) => {
    fakeRpc(200, {})
    const response = await post('/v1/rpc', body)
    expect(response.status).toBe(400)
    expect(upstreamCalls).toHaveLength(0)
  })

  it('answers 413 for an oversized body', async () => {
    fakeRpc(200, {})
    const response = await post('/v1/rpc', { ...call('getBalance'), params: ['x'.repeat(70_000)] })
    expect(response.status).toBe(413)
  })

  it.each([
    [429, 503, 'upstream_busy'],
    [500, 502, 'upstream_error'],
  ])('maps an upstream %i to %i without leaking the RPC URL', async (upstream, status, code) => {
    fakeRpc(upstream, { error: 'nope' })
    const response = await post('/v1/rpc', call('getBalance'))
    expect(response.status).toBe(status)
    const text = await response.text()
    expect(errorEnvelopeSchema.parse(JSON.parse(text)).error.code).toBe(code)
    expect(text).not.toContain('rpc.test')
  })
})
