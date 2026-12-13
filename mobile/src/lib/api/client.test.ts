import { describe, expect, it, vi } from 'vitest'

import { ApiError, isRetryableError } from './api-error'
import { createApiClient } from './client'

// The real session module reads expo-secure-store, a native module; these tests pass their own token.
vi.mock('@/lib/session', () => ({ currentSessionToken: () => undefined }))

const BASE = 'https://api.example.test/'

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

function clientWith(fetchImpl: typeof fetch, extra: { token?: string; timeoutMs?: number } = {}) {
  return createApiClient({
    baseUrl: BASE,
    fetchImpl,
    getSessionToken: () => extra.token,
    timeoutMs: extra.timeoutMs,
  })
}

async function failure(promise: Promise<unknown>): Promise<ApiError> {
  const error = await promise.then(
    () => undefined,
    (e: unknown) => e,
  )
  expect(error).toBeInstanceOf(ApiError)
  return error as ApiError
}

describe('createApiClient', () => {
  it('parses a valid health response and joins the URL without a double slash', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => jsonResponse({ ok: true, pollerLastRunAt: null }))
    const data = await clientWith(fetchImpl).getHealth()
    expect(data).toEqual({ ok: true, pollerLastRunAt: null })
    expect(fetchImpl.mock.calls[0]?.[0]).toBe('https://api.example.test/v1/health')
  })

  it('fetches the sample wallets from /v1/sample-wallets and parses them', async () => {
    const wallets = [{ address: '6GeteZvhByTRwmK39rda8GXoPdtS3Qrq6phEhcqPrhGx', label: 'Sample wallet A', note: 'n' }]
    const fetchImpl = vi.fn<typeof fetch>(async () => jsonResponse({ wallets }))
    expect(await clientWith(fetchImpl).getSampleWallets()).toEqual({ wallets })
    expect(fetchImpl.mock.calls[0]?.[0]).toBe('https://api.example.test/v1/sample-wallets')
  })

  it('attaches the session token when there is one', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => jsonResponse({ ok: true, pollerLastRunAt: null }))
    await clientWith(fetchImpl, { token: 'session-123' }).getHealth()
    const headers = fetchImpl.mock.calls[0]?.[1]?.headers as Record<string, string>
    expect(headers.authorization).toBe('Bearer session-123')
  })

  it('sends no authorization header without a token', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => jsonResponse({ ok: true, pollerLastRunAt: null }))
    await clientWith(fetchImpl).getHealth()
    const headers = fetchImpl.mock.calls[0]?.[1]?.headers as Record<string, string>
    expect(headers.authorization).toBeUndefined()
  })

  it('maps a thrown fetch to a network error', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => {
      throw new TypeError('Network request failed')
    })
    const error = await failure(clientWith(fetchImpl).getHealth())
    expect(error.kind).toBe('network')
    expect(isRetryableError(error)).toBe(true)
  })

  it('maps a timeout to a network error', async () => {
    const fetchImpl = vi.fn<typeof fetch>(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
        }),
    )
    const error = await failure(clientWith(fetchImpl, { timeoutMs: 5 }).getHealth())
    expect(error.kind).toBe('network')
    expect(error.message).toContain('timed out')
  })

  it('rethrows a cancel from the caller unchanged', async () => {
    const controller = new AbortController()
    const fetchImpl = vi.fn<typeof fetch>(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
        }),
    )
    const pending = clientWith(fetchImpl).getHealth(controller.signal)
    controller.abort()
    await expect(pending).rejects.toBeInstanceOf(DOMException)
  })

  it.each([
    [401, 'unauthorized', false],
    [403, 'unauthorized', false],
    [429, 'rate_limited', false],
    [404, 'server', false],
    [500, 'server', true],
    [503, 'server', true],
  ] as const)('maps HTTP %i to %s (retryable: %s)', async (status, kind, retryable) => {
    const fetchImpl = vi.fn<typeof fetch>(async () =>
      jsonResponse({ error: { code: 'some_code', message: 'Some message.' } }, status),
    )
    const error = await failure(clientWith(fetchImpl).getHealth())
    expect(error.kind).toBe(kind)
    expect(error.status).toBe(status)
    expect(error.code).toBe('some_code')
    expect(error.message).toBe('Some message.')
    expect(isRetryableError(error)).toBe(retryable)
  })

  it('keeps the status when an error body is not an envelope', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => new Response('Bad gateway', { status: 502 }))
    const error = await failure(clientWith(fetchImpl).getHealth())
    expect(error.kind).toBe('server')
    expect(error.status).toBe(502)
    expect(error.code).toBeUndefined()
  })

  it('rejects a body that is not JSON', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => new Response('<html></html>', { status: 200 }))
    const error = await failure(clientWith(fetchImpl).getHealth())
    expect(error.kind).toBe('invalid_response')
    expect(isRetryableError(error)).toBe(false)
  })

  it('rejects a body that does not match the contract', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => jsonResponse({ ok: 'yes' }))
    const error = await failure(clientWith(fetchImpl).getHealth())
    expect(error.kind).toBe('invalid_response')
  })

  it('fails clearly when the API URL is not configured', async () => {
    const client = createApiClient({ baseUrl: undefined, fetchImpl: vi.fn<typeof fetch>() })
    await expect(client.getHealth()).rejects.toThrow('EXPO_PUBLIC_API_URL is not set')
  })
})

describe('getPortfolio', () => {
  const ADDRESS = '93fJBbpiErvKNY9yipK4XkGAnE2TkR9VRezNg48KD3Jz'
  const body = {
    address: ADDRESS,
    paperTotalUsd: 10,
    exitTotalUsd: 9,
    gapPct: 10,
    gapUsd: 1,
    holdings: [],
    dustHiddenCount: 2,
    updatedAt: '2026-12-13T10:00:00.000Z',
    source: 'live',
  }

  it('asks for the wallet without dust by default and parses the portfolio', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => jsonResponse(body))
    const data = await clientWith(fetchImpl).getPortfolio(ADDRESS, { includeDust: false })
    expect(fetchImpl.mock.calls[0]?.[0]).toBe(`https://api.example.test/v1/wallets/${ADDRESS}/portfolio`)
    expect(data.dustHiddenCount).toBe(2)
  })

  it('asks for dust when the user shows it', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => jsonResponse(body))
    await clientWith(fetchImpl).getPortfolio(ADDRESS, { includeDust: true })
    expect(fetchImpl.mock.calls[0]?.[0]).toBe(`https://api.example.test/v1/wallets/${ADDRESS}/portfolio?includeDust=1`)
  })

  it('keeps the error code of a refused address', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () =>
      jsonResponse({ error: { code: 'invalid_address', message: 'That is not a valid Solana wallet address.' } }, 400),
    )
    const error = await failure(clientWith(fetchImpl).getPortfolio('not-an-address', { includeDust: false }))
    expect(error.code).toBe('invalid_address')
    expect(fetchImpl.mock.calls[0]?.[0]).toBe('https://api.example.test/v1/wallets/not-an-address/portfolio')
  })
})

describe('isRetryableError', () => {
  it('does not retry errors that are not API errors', () => {
    expect(isRetryableError(new Error('boom'))).toBe(false)
  })
})

describe('sign-in endpoints', () => {
  const payload = {
    domain: 'exit-api.example.test',
    uri: 'https://exit-api.example.test',
    statement: 'Sign in to Exit.',
    nonce: '0123456789abcdef0123456789abcdef',
    issuedAt: '2026-12-13T10:00:00.000Z',
    expirationTime: '2026-12-13T10:10:00.000Z',
    version: '1',
    chainId: 'solana:mainnet',
  }
  const wallet = { address: 'A', skrName: null, isSeeker: false, slotLimit: 3, slotsUsed: 0 }

  it('asks for a nonce with POST and returns the payload unchanged', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => jsonResponse({ payload }))
    expect(await clientWith(fetchImpl).createSiwsNonce()).toEqual({ payload })
    expect(fetchImpl.mock.calls[0]?.[0]).toBe('https://api.example.test/v1/auth/siws/nonce')
    expect(fetchImpl.mock.calls[0]?.[1]?.method).toBe('POST')
  })

  it('sends the signed message as JSON and parses the session', async () => {
    const session = { token: 't', expiresAt: '2027-01-12T10:00:00.000Z', wallet }
    const fetchImpl = vi.fn<typeof fetch>(async () => jsonResponse(session))
    const body = { address: 'A'.repeat(43), signedMessage: 'bWVzc2FnZQ==', signature: 'c2ln', nonce: payload.nonce }
    expect(await clientWith(fetchImpl).verifySiws(body)).toEqual(session)
    expect(JSON.parse(String(fetchImpl.mock.calls[0]?.[1]?.body))).toEqual(body)
  })

  it('keeps the code of an expired nonce so the app can retry once', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () =>
      jsonResponse({ error: { code: 'nonce_expired', message: 'This sign-in request expired.' } }, 401),
    )
    const error = await failure(
      clientWith(fetchImpl).verifySiws({
        address: 'A'.repeat(43),
        signedMessage: 'x',
        signature: 'y',
        nonce: 'z'.repeat(8),
      }),
    )
    expect(error.kind).toBe('unauthorized')
    expect(error.code).toBe('nonce_expired')
  })

  it('reads the profile with the session token attached', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => jsonResponse(wallet))
    expect(await clientWith(fetchImpl, { token: 'session-1' }).getMe()).toEqual(wallet)
    const headers = fetchImpl.mock.calls[0]?.[1]?.headers as Record<string, string>
    expect(headers.authorization).toBe('Bearer session-1')
  })
})

describe('exit endpoints', () => {
  const never = (_url: RequestInfo | URL, init?: RequestInit) =>
    new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
    })

  it('asks for a quote by percent and keeps the code of a refusal', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () =>
      jsonResponse({ error: { code: 'insufficient_balance', message: 'This wallet holds none of this token.' } }, 422),
    )
    const body = { mint: 'M'.repeat(43), output: 'USDC' as const, percent: 100 as const }
    const error = await failure(clientWith(fetchImpl, { token: 's' }).quoteExit(body))
    expect(fetchImpl.mock.calls[0]?.[0]).toBe('https://api.example.test/v1/exits/quote')
    expect(fetchImpl.mock.calls[0]?.[1]?.method).toBe('POST')
    expect(JSON.parse(String(fetchImpl.mock.calls[0]?.[1]?.body))).toEqual(body)
    expect(error.status).toBe(422)
    expect(error.code).toBe('insufficient_balance')
  })

  it('submits the signed transaction and parses the result', async () => {
    const result = { signature: 'sig', status: 'pending', receivedAmount: null, failure: null }
    const fetchImpl = vi.fn<typeof fetch>(async () => jsonResponse(result))
    const body = { requestId: 'r-1', signedTransaction: 'AQID' }
    expect(await clientWith(fetchImpl).submitExit(body)).toEqual(result)
    expect(JSON.parse(String(fetchImpl.mock.calls[0]?.[1]?.body))).toEqual(body)
  })

  it('gives a submit longer than the usual timeout, because the backend waits for the swap to land', async () => {
    vi.useFakeTimers()
    try {
      const fetchImpl = vi.fn<typeof fetch>(never)
      const pending = failure(clientWith(fetchImpl).submitExit({ requestId: 'r', signedTransaction: 'AQID' }))
      await vi.advanceTimersByTimeAsync(50_000)
      expect(fetchImpl.mock.calls[0]?.[1]?.signal?.aborted).toBe(false)
      await vi.advanceTimersByTimeAsync(10_000)
      const error = await pending
      expect(error.kind).toBe('network')
      expect(error.message).toContain('60000 ms')
    } finally {
      vi.useRealTimers()
    }
  })

  it('reads the status of a signature', async () => {
    const status = { signature: 'abc', status: 'confirmed', failure: null }
    const fetchImpl = vi.fn<typeof fetch>(async () => jsonResponse(status))
    expect(await clientWith(fetchImpl).getExitStatus('abc')).toEqual(status)
    expect(fetchImpl.mock.calls[0]?.[0]).toBe('https://api.example.test/v1/exits/abc')
  })
})

describe('push endpoints', () => {
  it('registers this phone with its push token and parses the device id', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => jsonResponse({ id: 'device-1' }))
    const body = { fcmToken: 'token:' + 'a'.repeat(40), model: 'SM-S916B', appVersion: '0.1.0' }
    expect(await clientWith(fetchImpl, { token: 's' }).registerDevice(body)).toEqual({ id: 'device-1' })
    expect(fetchImpl.mock.calls[0]?.[0]).toBe('https://api.example.test/v1/devices')
    expect(fetchImpl.mock.calls[0]?.[1]?.method).toBe('POST')
    expect(JSON.parse(String(fetchImpl.mock.calls[0]?.[1]?.body))).toEqual(body)
  })

  it('accepts the empty 204 answer when a phone is removed', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => new Response(null, { status: 204 }))
    await expect(clientWith(fetchImpl, { token: 's' }).unregisterDevice('device 1')).resolves.toBeUndefined()
    expect(fetchImpl.mock.calls[0]?.[0]).toBe('https://api.example.test/v1/devices/device%201')
    expect(fetchImpl.mock.calls[0]?.[1]?.method).toBe('DELETE')
  })

  it('still refuses an empty 200 answer', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => new Response(null, { status: 200 }))
    const error = await failure(clientWith(fetchImpl).sendTestAlarm())
    expect(error.kind).toBe('invalid_response')
  })

  it('sends a test alarm and keeps the code of a phone that is not registered', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () =>
      jsonResponse(
        { error: { code: 'no_devices', message: 'Turn on notifications in Exit on this phone first.' } },
        409,
      ),
    )
    const error = await failure(clientWith(fetchImpl, { token: 's' }).sendTestAlarm())
    expect(fetchImpl.mock.calls[0]?.[0]).toBe('https://api.example.test/v1/alarms/test')
    expect(fetchImpl.mock.calls[0]?.[1]?.method).toBe('POST')
    expect(error.code).toBe('no_devices')
  })
})
