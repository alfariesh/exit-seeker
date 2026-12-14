import { describe, expect, it } from 'vitest'

import { ApiError } from '@/lib/api/api-error'
import { nameLookupProblem, parseWatchInput } from './watch-input'

const ADDRESS = 'DKL92bc1PSzTTpaTX3qpN8zMRQZrwdtUFfjomXCDKimr'

describe('parseWatchInput', () => {
  it('reads a pasted address, trimmed', () => {
    expect(parseWatchInput(` ${ADDRESS}\n`)).toEqual({ kind: 'address', address: ADDRESS })
  })
  it('reads a .skr name, lowercased', () => {
    expect(parseWatchInput(' Alice.skr ')).toEqual({ kind: 'name', name: 'alice.skr' })
  })
  it.each(['', 'alice', 'alice.sol', 'not an address'])('refuses %s', (text) => {
    expect(parseWatchInput(text)).toEqual({ kind: 'invalid' })
  })
})

describe('nameLookupProblem', () => {
  it('tells an unknown name from an outage', () => {
    expect(nameLookupProblem(new ApiError('server', 'x', { status: 404, code: 'name_not_found' }))).toBe('not_found')
    expect(nameLookupProblem(new ApiError('server', 'x', { status: 503, code: 'rpc_unavailable' }))).toBe('unavailable')
  })
  it('names a lost connection', () => {
    expect(nameLookupProblem(new ApiError('network', 'x'))).toBe('offline')
  })
  it('treats a refused name as one to paste by address', () => {
    expect(nameLookupProblem(new ApiError('server', 'x', { status: 400, code: 'invalid_name' }))).toBe('unsupported')
    expect(nameLookupProblem(new ApiError('server', 'x', { status: 422, code: 'name_unsupported' }))).toBe(
      'unsupported',
    )
  })
  it('falls back to "try later" for anything else', () => {
    expect(nameLookupProblem(new Error('boom'))).toBe('unavailable')
    expect(nameLookupProblem(new ApiError('rate_limited', 'x', { status: 429 }))).toBe('unavailable')
  })
})
