import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { waitForForeground } from './foreground'

function fakeAppState(initial: string) {
  const listeners = new Set<(state: string) => void>()
  const source = {
    currentState: initial,
    addEventListener: (_type: 'change', listener: (state: string) => void) => {
      listeners.add(listener)
      return { remove: () => listeners.delete(listener) }
    },
  }
  const change = (state: string) => {
    source.currentState = state
    for (const listener of [...listeners]) listener(state)
  }
  return { source, change, listeners }
}

function track(promise: Promise<void>) {
  const result = { done: false }
  void promise.then(() => {
    result.done = true
  })
  return result
}

describe('waitForForeground', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  it('waits only the settle time when the app is on screen', async () => {
    const { source, listeners } = fakeAppState('active')
    const result = track(waitForForeground(source, { settleMs: 300 }))
    await vi.advanceTimersByTimeAsync(299)
    expect(result.done).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(result.done).toBe(true)
    expect(listeners.size).toBe(0)
  })

  it('waits for the app to come back, then for the settle time', async () => {
    const { source, change, listeners } = fakeAppState('background')
    const result = track(waitForForeground(source, { timeoutMs: 10_000, settleMs: 300 }))
    await vi.advanceTimersByTimeAsync(5_000)
    change('inactive')
    await vi.advanceTimersByTimeAsync(1_000)
    expect(result.done).toBe(false)
    change('active')
    await vi.advanceTimersByTimeAsync(300)
    expect(result.done).toBe(true)
    expect(listeners.size).toBe(0)
  })

  it('goes on after the timeout when the app never comes back', async () => {
    const { source, listeners } = fakeAppState('background')
    const result = track(waitForForeground(source, { timeoutMs: 10_000, settleMs: 300 }))
    await vi.advanceTimersByTimeAsync(10_299)
    expect(result.done).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(result.done).toBe(true)
    expect(listeners.size).toBe(0)
  })
})
