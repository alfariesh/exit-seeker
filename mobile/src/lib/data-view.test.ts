import { describe, expect, it, vi } from 'vitest'

import { ApiError } from './api/api-error'
import { apiErrorCodeCopy, apiErrorCopy, apiErrorMessage, stateCopy } from './copy'
import type { QueryViewInput } from './data-view-state'
import { toDataView, withDevDataState } from './data-view-state'

type Data = { value: number }

function input(overrides: Partial<QueryViewInput<Data>> = {}): QueryViewInput<Data> {
  return {
    data: undefined,
    error: null,
    fetchStatus: 'idle',
    isOnline: true,
    updatedAt: undefined,
    refetch: vi.fn(async () => undefined),
    ...overrides,
  }
}

describe('toDataView', () => {
  it('is loading while the first fetch runs', () => {
    expect(toDataView(input({ fetchStatus: 'fetching' })).status).toBe('loading')
  })

  it('shows data with its upstream time', () => {
    const view = toDataView(input({ data: { value: 1 }, updatedAt: 1_000 }))
    expect(view).toMatchObject({ status: 'ready', data: { value: 1 }, isOffline: false, updatedAt: 1_000 })
    expect(view.status === 'ready' && view.refreshError).toBeUndefined()
  })

  it('keeps cached data on screen when offline, marked offline', () => {
    const view = toDataView(input({ data: { value: 1 }, updatedAt: 1_000, isOnline: false, fetchStatus: 'paused' }))
    expect(view).toMatchObject({ status: 'ready', isOffline: true, updatedAt: 1_000 })
  })

  it('keeps data on screen when a refresh fails online, and says why', () => {
    const error = new ApiError('server', 'HTTP 502', { status: 502, code: 'upstream_error' })
    const view = toDataView(input({ data: { value: 1 }, updatedAt: 1_000, error }))
    expect(view).toMatchObject({ status: 'ready', refreshError: apiErrorCodeCopy.upstream_error })
  })

  it('does not call an offline refresh a failure', () => {
    const error = new ApiError('network', 'Network request failed')
    const view = toDataView(input({ data: { value: 1 }, error, isOnline: false }))
    expect(view.status === 'ready' && view.refreshError).toBeUndefined()
  })

  it('shows the error when nothing is cached', () => {
    const refetch = vi.fn(async () => undefined)
    const error = new ApiError('server', 'bad', { status: 400, code: 'invalid_address' })
    const view = toDataView(input({ error, refetch }))
    expect(view).toMatchObject({ status: 'error', message: apiErrorCodeCopy.invalid_address })
    if (view.status === 'error') view.retry()
    expect(refetch).toHaveBeenCalledOnce()
  })

  it('says so when offline with nothing cached, instead of loading forever', () => {
    expect(toDataView(input({ fetchStatus: 'paused', isOnline: false }))).toMatchObject({
      status: 'error',
      message: stateCopy.offlineNoCache,
    })
  })

  it('refresh resolves after the refetch', async () => {
    const refetch = vi.fn(async () => undefined)
    const view = toDataView(input({ data: { value: 1 }, refetch }))
    if (view.status === 'ready') await view.refresh?.()
    expect(refetch).toHaveBeenCalledOnce()
  })
})

describe('withDevDataState', () => {
  const ready = toDataView(input({ data: { value: 1 }, updatedAt: 5 }))
  const empty = { value: 0 }

  it('leaves the view alone in ready', () => {
    expect(withDevDataState(ready, 'ready', empty)).toBe(ready)
  })

  it('forces each other state', () => {
    expect(withDevDataState(ready, 'loading', empty).status).toBe('loading')
    expect(withDevDataState(ready, 'error', empty).status).toBe('error')
    expect(withDevDataState(ready, 'empty', empty)).toMatchObject({ status: 'ready', data: empty })
    expect(withDevDataState(ready, 'offline', empty)).toMatchObject({ status: 'ready', isOffline: true, updatedAt: 5 })
  })
})

describe('apiErrorMessage', () => {
  it('prefers the words for a known server code, then the kind', () => {
    expect(apiErrorMessage(new ApiError('server', 'x', { code: 'data_delayed' }))).toBe(apiErrorCodeCopy.data_delayed)
    expect(apiErrorMessage(new ApiError('server', 'x', { code: 'something_new' }))).toBe(apiErrorCopy.server)
    expect(apiErrorMessage(new ApiError('rate_limited', 'x'))).toBe(apiErrorCopy.rate_limited)
    expect(apiErrorMessage(new Error('boom'))).toBe(apiErrorCopy.unknown)
  })
})
