// Every failure of the API client becomes one of these kinds, so screens can choose copy and
// React Query can choose whether to retry without looking at raw fetch errors.
export type ApiErrorKind = 'network' | 'unauthorized' | 'rate_limited' | 'server' | 'invalid_response'

export interface ApiErrorDetails {
  status?: number
  code?: string
}

export class ApiError extends Error {
  readonly kind: ApiErrorKind
  readonly status: number | undefined
  readonly code: string | undefined

  constructor(kind: ApiErrorKind, message: string, details: ApiErrorDetails = {}) {
    super(message)
    this.name = 'ApiError'
    this.kind = kind
    this.status = details.status
    this.code = details.code
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
}

// Retry only what can succeed on a second try: lost connections and 5xx answers.
export function isRetryableError(error: unknown): boolean {
  if (!isApiError(error)) return false
  if (error.kind === 'network') return true
  return error.kind === 'server' && error.status !== undefined && error.status >= 500
}
