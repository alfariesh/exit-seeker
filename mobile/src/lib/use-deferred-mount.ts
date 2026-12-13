import { useEffect, useState } from 'react'

/**
 * False on the first render, true `delayMs` later. A screen uses it to draw what is on show first and mount the
 * heavier parts below the fold once its opening transition is under way, so a tap answers faster on a slow phone.
 */
export function useDeferredMount(delayMs = 240) {
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setIsReady(true), delayMs)
    return () => clearTimeout(timer)
  }, [delayMs])

  return isReady
}
