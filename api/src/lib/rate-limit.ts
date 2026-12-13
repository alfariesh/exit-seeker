// Best-effort fixed-window limit per key (an IP address) inside one isolate (ARCHITECTURE.md §4.3). Cloudflare
// runs many isolates, so this caps bursts from one client rather than enforcing an exact global number.
export class FixedWindowLimiter {
  private readonly windows = new Map<string, { start: number; count: number }>()

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
    private readonly maxKeys = 10_000,
  ) {}

  /** Counts one hit for `key`. Returns 0 when allowed, or the seconds until the window resets. */
  hit(key: string, now: number): number {
    const current = this.windows.get(key)
    if (!current || now - current.start >= this.windowMs) {
      if (this.windows.size >= this.maxKeys) this.prune(now)
      this.windows.set(key, { start: now, count: 1 })
      return 0
    }
    current.count += 1
    if (current.count <= this.limit) return 0
    return Math.ceil((current.start + this.windowMs - now) / 1000)
  }

  private prune(now: number): void {
    for (const [key, value] of this.windows) {
      if (now - value.start >= this.windowMs) this.windows.delete(key)
    }
    // Still full: drop the oldest keys (Map keeps insertion order).
    for (const key of this.windows.keys()) {
      if (this.windows.size < this.maxKeys) break
      this.windows.delete(key)
    }
  }
}
