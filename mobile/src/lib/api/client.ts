import { z } from 'zod'

import { apiUrl } from '@/lib/env'
import { currentSessionToken } from '@/lib/session'
import { ApiError } from './api-error'
import type {
  AlarmRuleCreate,
  AlarmRuleUpdate,
  ChartRange,
  DeviceRegister,
  ExitQuoteRequest,
  ExitSubmitRequest,
  SiwsVerifyRequest,
} from './contract'
import {
  alarmHistoryResponseSchema,
  alarmRuleSchema,
  alarmRulesResponseSchema,
  alarmTestResponseSchema,
  deviceResponseSchema,
  errorEnvelopeSchema,
  exitQuoteSchema,
  exitStatusSchema,
  exitSubmitResponseSchema,
  healthResponseSchema,
  meSchema,
  skrNameResponseSchema,
  portfolioSchema,
  sampleWalletsResponseSchema,
  sessionResponseSchema,
  siwsNonceResponseSchema,
  tokenChartSchema,
  tokenDetailSchema,
} from './contract'

const DEFAULT_TIMEOUT_MS = 15_000
// The backend waits up to 45 s for the aggregator to land an exit before it answers `pending` (D-036).
const EXIT_SUBMIT_TIMEOUT_MS = 60_000
// What a route that answers 204 (no body) parses to.
const noContentSchema = z.undefined()

export interface ApiClientConfig {
  baseUrl: string | undefined
  fetchImpl?: typeof fetch
  // The Sign in with Solana session, attached to every request while it is valid.
  getSessionToken?: () => string | null | undefined
  timeoutMs?: number
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
  timeoutMs?: number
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
    { method = 'GET', body, signal, timeoutMs: requestTimeoutMs = timeoutMs }: ApiRequestOptions = {},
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
    }, requestTimeoutMs)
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
        timedOut ? `Request timed out after ${requestTimeoutMs} ms` : `Network request failed: ${describe(cause)}`,
      )
    } finally {
      clearTimeout(timer)
      signal?.removeEventListener('abort', onCallerAbort)
    }

    const payload = response.status === 204 ? undefined : await readJson(response)

    if (!response.ok) {
      const envelope = errorEnvelopeSchema.safeParse(payload)
      const code = envelope.success ? envelope.data.error.code : undefined
      const message = envelope.success ? envelope.data.error.message : `HTTP ${response.status}`
      throw new ApiError(kindForStatus(response.status), message, { status: response.status, code })
    }

    if (payload === undefined && response.status !== 204) {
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
    getToken: (mint: string, wallet: string | null, signal?: AbortSignal) =>
      request(
        `/v1/tokens/${encodeURIComponent(mint)}${wallet ? `?wallet=${encodeURIComponent(wallet)}` : ''}`,
        tokenDetailSchema,
        { signal },
      ),
    getTokenChart: (mint: string, range: ChartRange, signal?: AbortSignal) =>
      request(`/v1/tokens/${encodeURIComponent(mint)}/chart?range=${range}`, tokenChartSchema, { signal }),
    getSampleWallets: (signal?: AbortSignal) => request('/v1/sample-wallets', sampleWalletsResponseSchema, { signal }),
    createSiwsNonce: () => request('/v1/auth/siws/nonce', siwsNonceResponseSchema, { method: 'POST' }),
    verifySiws: (body: SiwsVerifyRequest) =>
      request('/v1/auth/siws/verify', sessionResponseSchema, { method: 'POST', body }),
    getMe: (signal?: AbortSignal) => request('/v1/me', meSchema, { signal }),
    getSkrName: (name: string, signal?: AbortSignal) =>
      request(`/v1/names/${encodeURIComponent(name)}`, skrNameResponseSchema, { signal }),
    quoteExit: (body: ExitQuoteRequest, signal?: AbortSignal) =>
      request('/v1/exits/quote', exitQuoteSchema, { method: 'POST', body, signal }),
    submitExit: (body: ExitSubmitRequest) =>
      request('/v1/exits/submit', exitSubmitResponseSchema, {
        method: 'POST',
        body,
        timeoutMs: EXIT_SUBMIT_TIMEOUT_MS,
      }),
    getExitStatus: (signature: string, signal?: AbortSignal) =>
      request(`/v1/exits/${encodeURIComponent(signature)}`, exitStatusSchema, { signal }),
    registerDevice: (body: DeviceRegister) => request('/v1/devices', deviceResponseSchema, { method: 'POST', body }),
    unregisterDevice: (id: string) =>
      request(`/v1/devices/${encodeURIComponent(id)}`, noContentSchema, { method: 'DELETE' }),
    sendTestAlarm: () => request('/v1/alarms/test', alarmTestResponseSchema, { method: 'POST' }),
    getAlarmRules: (signal?: AbortSignal) => request('/v1/alarms', alarmRulesResponseSchema, { signal }),
    getAlarmHistory: (signal?: AbortSignal) => request('/v1/alarms/history', alarmHistoryResponseSchema, { signal }),
    createAlarmRule: (body: AlarmRuleCreate) => request('/v1/alarms', alarmRuleSchema, { method: 'POST', body }),
    updateAlarmRule: (id: string, body: AlarmRuleUpdate) =>
      request(`/v1/alarms/${encodeURIComponent(id)}`, alarmRuleSchema, { method: 'PUT', body }),
    deleteAlarmRule: (id: string) =>
      request(`/v1/alarms/${encodeURIComponent(id)}`, noContentSchema, { method: 'DELETE' }),
    snoozeAlarmRule: (id: string) =>
      request(`/v1/alarms/${encodeURIComponent(id)}/snooze`, alarmRuleSchema, { method: 'POST' }),
  }
}

export const apiClient = createApiClient({ baseUrl: apiUrl, getSessionToken: () => currentSessionToken() })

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
