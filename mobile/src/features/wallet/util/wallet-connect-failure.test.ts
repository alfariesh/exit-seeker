import { describe, expect, it } from 'vitest'

import { walletConnectFailure } from './wallet-connect-failure'

describe('walletConnectFailure', () => {
  it('recognises a phone without a wallet app', () => {
    const error = Object.assign(new Error('Found no installed wallet that supports the mobile wallet protocol.'), {
      code: 'ERROR_WALLET_NOT_FOUND',
    })
    expect(walletConnectFailure(error)).toBe('no_wallet')
  })

  it('recognises leaving the wallet with Back, in both shapes seen on the phone', () => {
    expect(walletConnectFailure({ code: 'Session not established: Local association cancelled by user' })).toBe(
      'cancelled',
    )
    expect(walletConnectFailure(new Error('java.util.concurrent.CancellationException'))).toBe('cancelled')
    expect(walletConnectFailure({ code: 'ERROR_ASSOCIATION_CANCELLED' })).toBe('cancelled')
  })

  it('recognises Decline in the wallet', () => {
    expect(walletConnectFailure({ code: -1, message: '-1/authorization request failed' })).toBe('declined')
  })

  it('recognises a declined sign request', () => {
    expect(walletConnectFailure(new Error('sign request declined'))).toBe('declined')
  })

  it('recognises a wallet that never answered or dropped the session', () => {
    expect(walletConnectFailure({ code: 'ERROR_SESSION_TIMEOUT', message: 'x' })).toBe('timeout')
    expect(walletConnectFailure({ code: 'ERROR_SESSION_CLOSED', message: 'The wallet session dropped' })).toBe(
      'timeout',
    )
    expect(walletConnectFailure(new Error('java.util.concurrent.TimeoutException'))).toBe('timeout')
    expect(walletConnectFailure(new Error('Request timed out'))).toBe('timeout')
  })

  it('reports anything else as other', () => {
    expect(walletConnectFailure(new Error('socket closed'))).toBe('other')
    expect(walletConnectFailure(undefined)).toBe('other')
    expect(walletConnectFailure('boom')).toBe('other')
  })
})
