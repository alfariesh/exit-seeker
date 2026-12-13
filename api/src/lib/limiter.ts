// Token bucket: `capacity` tokens, refilled evenly over one minute. Holds plain numbers only, so one instance can
// be shared by every request in an isolate without carrying request state (no promises or I/O objects).
export class TokenBucket {
  private tokens: number
  private updatedAt: number

  constructor(
    private readonly capacity: number,
    now: number,
  ) {
    this.tokens = capacity
    this.updatedAt = now
  }

  /** Takes one token. Returns 0 when it was free, or the milliseconds the caller must wait for it. */
  take(now: number): number {
    const refillPerMs = this.capacity / 60_000
    this.tokens = Math.min(this.capacity, this.tokens + Math.max(0, now - this.updatedAt) * refillPerMs)
    this.updatedAt = now
    this.tokens -= 1
    if (this.tokens >= 0) return 0
    return Math.ceil(-this.tokens / refillPerMs)
  }

  /** Gives back a token taken by a caller that decided not to wait. */
  refund(): void {
    this.tokens = Math.min(this.capacity, this.tokens + 1)
  }
}
