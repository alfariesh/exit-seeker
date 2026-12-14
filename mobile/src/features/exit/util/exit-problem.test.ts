import { describe, expect, it } from 'vitest'

import { ApiError } from '@/lib/api/api-error'
import {
  apiProblem,
  canRetryQuote,
  failureProblem,
  isFinalQuoteProblem,
  submitOutcomeUnknown,
  walletProblem,
} from './exit-problem'

const api = (kind: ConstructorParameters<typeof ApiError>[0], message: string, status?: number, code?: string) =>
  new ApiError(kind, message, { status, code })

describe('apiProblem', () => {
  it('tells an empty wallet (live message, D-036) apart from too large an amount', () => {
    const empty = api(
      'server',
      'This wallet holds none of this token, so there is nothing to sell.',
      422,
      'insufficient_balance',
    )
    const tooMuch = api(
      'server',
      'That is more than this wallet holds. Choose a smaller amount.',
      422,
      'insufficient_balance',
    )
    expect(apiProblem(empty)).toBe('nothing_held')
    expect(apiProblem(tooMuch)).toBe('too_much')
    expect(isFinalQuoteProblem('nothing_held')).toBe(true)
    expect(isFinalQuoteProblem('too_much')).toBe(false)
  })

  it('keeps "nothing to swap" in the form, where the other output can be chosen, without a pointless retry', () => {
    expect(isFinalQuoteProblem('same_asset')).toBe(false)
    expect(canRetryQuote('same_asset')).toBe(false)
    expect(canRetryQuote('no_route')).toBe(true)
  })

  it('maps the other quote and submit codes', () => {
    expect(apiProblem(api('server', 'x', 422, 'no_route'))).toBe('no_route')
    expect(apiProblem(api('server', 'x', 422, 'amount_too_small'))).toBe('amount_too_small')
    expect(apiProblem(api('server', 'x', 503, 'upstream_busy'))).toBe('busy')
    expect(apiProblem(api('unauthorized', 'x', 403, 'not_signed_by_wallet'))).toBe('wrong_account')
    expect(apiProblem(api('rate_limited', 'x', 429, 'rate_limited'))).toBe('busy')
  })

  it('falls back on the kind of failure', () => {
    expect(apiProblem(api('network', 'Network request failed'))).toBe('network')
    expect(apiProblem(api('unauthorized', 'Sign in to continue.', 401, 'unauthorized'))).toBe('signed_out')
    expect(apiProblem(api('server', 'x', 500, 'internal'))).toBe('other')
    expect(apiProblem(new Error('boom'))).toBe('other')
  })
})

describe('submitOutcomeUnknown: after the wallet signed, which failures leave the sale possibly sent', () => {
  it.each([
    ['a lost connection', api('network', 'offline')],
    ['an unreadable answer', api('invalid_response', 'bad shape', 200)],
    ['a server error with no reason', api('server', 'Something went wrong on our side.', 500, 'internal_error')],
    ['a gateway error', api('server', 'The swap service is unavailable right now.', 502, 'upstream_error')],
  ])('%s: unknown', (_, error) => {
    expect(submitOutcomeUnknown(error)).toBe(true)
  })

  it.each([
    ['the swap service is busy (nothing was accepted)', api('server', 'busy', 503, 'upstream_busy')],
    ['too many requests', api('rate_limited', 'slow down', 429, 'rate_limited')],
    ['a transaction the server refused', api('server', 'not signed', 403, 'not_signed_by_wallet')],
    ['a bad request', api('server', 'Expected the quote id', 400, 'invalid_request')],
    ['an ended session', api('unauthorized', 'Sign in to continue.', 401, 'unauthorized')],
    ['something that is not an API error', new Error('encode failed')],
  ])('%s: known not sent', (_, error) => {
    expect(submitOutcomeUnknown(error)).toBe(false)
  })
})

describe('walletProblem', () => {
  it('maps the wallet error shapes seen on the phone', () => {
    expect(walletProblem({ code: 'Session not established: Local association cancelled by user' })).toBe(
      'wallet_cancelled',
    )
    expect(walletProblem(new Error('-3/sign request declined'))).toBe('wallet_declined')
    expect(walletProblem({ code: 'ERROR_SESSION_TIMEOUT' })).toBe('wallet_timeout')
    expect(walletProblem({ code: 'ERROR_WALLET_NOT_FOUND' })).toBe('no_wallet')
    expect(walletProblem(new Error('???'))).toBe('other')
  })
})

describe('failureProblem', () => {
  it('maps execution failures and treats unknown ones as a failed swap', () => {
    expect(failureProblem({ code: 'quote_expired', message: 'x' })).toBe('quote_expired')
    expect(failureProblem({ code: 'price_moved', message: 'x' })).toBe('price_moved')
    expect(failureProblem({ code: 'not_landed', message: 'x' })).toBe('not_landed')
    expect(failureProblem({ code: 'something_new', message: 'x' })).toBe('swap_failed')
    expect(failureProblem(null)).toBe('swap_failed')
  })
})
