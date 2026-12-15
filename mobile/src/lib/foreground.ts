/** The part of React Native's `AppState` this module needs. */
export interface AppStateSource {
  readonly currentState: string | null | undefined
  addEventListener(type: 'change', listener: (state: string) => void): { remove(): void }
}

// A wallet that answers but never hands the screen back must not hold a request forever.
const FOREGROUND_TIMEOUT_MS = 10_000
// `active` arrives just before the system has finished giving the network back.
const SETTLE_MS = 300

/**
 * Resolves once the app is back on screen. From Android 15 on, an app loses its network 5 seconds after another
 * full-screen app covers it, and a wallet hands over its answer slightly before Exit is on top again: a request
 * sent at that moment fails although the phone is online (D-059). Call it between a wallet's answer and the first
 * request that follows.
 */
export async function waitForForeground(
  appState: AppStateSource,
  { timeoutMs = FOREGROUND_TIMEOUT_MS, settleMs = SETTLE_MS } = {},
): Promise<void> {
  if (appState.currentState !== 'active') {
    await new Promise<void>((resolve) => {
      const finish = () => {
        clearTimeout(timer)
        subscription.remove()
        resolve()
      }
      const timer = setTimeout(finish, timeoutMs)
      const subscription = appState.addEventListener('change', (state) => {
        if (state === 'active') finish()
      })
    })
  }
  await new Promise((resolve) => setTimeout(resolve, settleMs))
}
