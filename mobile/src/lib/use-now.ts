import { useEffect, useState } from 'react'

// The current time, refreshed on an interval, so "checked N min ago" stays true while a screen is open.
export function useNow(intervalMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(timer)
  }, [intervalMs])
  return now
}
