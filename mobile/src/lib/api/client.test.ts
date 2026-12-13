import { describe, expect, it, vi } from 'vitest'

import { ApiError, isRetryableError } from './api-error'
import { createApiClient } from './client'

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

describe('isRetryableError', () => {
  it('does not retry errors that are not API errors', () => {
    expect(isRetryableError(new Error('boom'))).toBe(false)
  })
})
