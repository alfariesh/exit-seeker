import type { z } from 'zod'

import { apiUrl } from '@/lib/env'
import { ApiError } from './api-error'
import { errorEnvelopeSchema, healthResponseSchema, portfolioSchema } from './contract'

const DEFAULT_TIMEOUT_MS = 15_000

export interface ApiClientConfig {
  baseUrl: string | undefined
  fetchImpl?: typeof fetch
  // The session token arrives with sign-in (Phase 3.2); until then nothing is attached.
  getSessionToken?: () => string | null | undefined
  timeoutMs?: number
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
}

export type ApiClient = ReturnType<typeof createApiClient>

export function createApiClient({
  baseUrl,
  fetchImpl = fetch,
  getSessionToken,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}: ApiClientConfig) {
  async function request<S extends z.ZodType>(
    path: string,
    schema: S,
    { method = 'GET', body, signal }: ApiRequestOptions = {},
  ): Promise<z.infer<S>> {
    if (!baseUrl) {
      throw new Error('EXPO_PUBLIC_API_URL is not set. Copy mobile/.env.example to mobile/.env and reload.')
    }

    const headers: Record<string, string> = { accept: 'application/json' }
    if (body !== undefined) headers['content-type'] = 'application/json'
    const token = getSessionToken?.()
    if (token) headers.authorization = `Bearer ${token}`

    // Our own controller, so a timeout and a cancel from React Query can both stop the request.
    const controller = new AbortController()
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, timeoutMs)
    const onCallerAbort = () => controller.abort()
    signal?.addEventListener('abort', onCallerAbort)

    let response: Response
    try {
      response = await fetchImpl(joinUrl(baseUrl, path), {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: controller.signal,
      })
    } catch (cause) {
      // A cancel requested by the caller is not a failure: rethrow it unchanged for React Query.
      if (signal?.aborted) throw cause
      throw new ApiError(
        'network',
        timedOut ? `Request timed out after ${timeoutMs} ms` : `Network request failed: ${describe(cause)}`,
      )
    } finally {
      clearTimeout(timer)
      signal?.removeEventListener('abort', onCallerAbort)
    }

    const payload = await readJson(response)

    if (!response.ok) {
      const envelope = errorEnvelopeSchema.safeParse(payload)
      const code = envelope.success ? envelope.data.error.code : undefined
      const message = envelope.success ? envelope.data.error.message : `HTTP ${response.status}`
      throw new ApiError(kindForStatus(response.status), message, { status: response.status, code })
    }

    if (payload === undefined) {
      throw new ApiError('invalid_response', `Response from ${path} is not JSON`, { status: response.status })
    }
    const parsed = schema.safeParse(payload)
    if (!parsed.success) {
      throw new ApiError('invalid_response', `Response from ${path} does not match the contract`, {
        status: response.status,
      })
    }
    return parsed.data
  }

  return {
    request,
    getHealth: (signal?: AbortSignal) => request('/v1/health', healthResponseSchema, { signal }),
    getPortfolio: (address: string, { includeDust }: { includeDust: boolean }, signal?: AbortSignal) =>
      request(
        `/v1/wallets/${encodeURIComponent(address)}/portfolio${includeDust ? '?includeDust=1' : ''}`,
        portfolioSchema,
        { signal },
      ),
  }
}

export const apiClient = createApiClient({ baseUrl: apiUrl })

function joinUrl(baseUrl: string, path: string) {
  return `${baseUrl.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`
}

function kindForStatus(status: number) {
  if (status === 401 || status === 403) return 'unauthorized' as const
  if (status === 429) return 'rate_limited' as const
  return 'server' as const
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json()
  } catch {
    return undefined
  }
}

function describe(cause: unknown) {
  return cause instanceof Error ? cause.message : String(cause)
}
