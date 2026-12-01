/**
 * In-memory sliding-window limiter. Per-instance only (serverless instances don't share memory), so
 * public routes combine it with a DB-backed check where one exists. Keys must already be hashed.
 */
export class SlidingWindowLimiter {
  private hits = new Map<string, number[]>();
  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
    private readonly maxKeys = 5000,
  ) {}

  /** Records a hit and returns whether it is allowed. */
  hit(key: string, now = Date.now()): { allowed: boolean; retryAfterSec: number } {
    const from = now - this.windowMs;
    const list = (this.hits.get(key) ?? []).filter((t) => t > from);
    if (list.length >= this.limit) {
      this.hits.set(key, list);
      return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((list[0]! + this.windowMs - now) / 1000)) };
    }
    list.push(now);
    this.hits.set(key, list);
    if (this.hits.size > this.maxKeys) {
      // Drop the oldest keys (Map preserves insertion order).
      for (const k of this.hits.keys()) {
        this.hits.delete(k);
        if (this.hits.size <= this.maxKeys * 0.9) break;
      }
    }
    return { allowed: true, retryAfterSec: 0 };
  }
}
