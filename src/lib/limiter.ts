export const MAX_FAILURES = 5
export const WINDOW_MS = 10 * 60 * 1000

/** Wrong attempts per key (an IP address) in a sliding window. Kept in memory: each server instance counts for itself. */
export class AttemptLimiter {
  private readonly failures = new Map<string, number[]>()

  constructor(
    private readonly max = MAX_FAILURES,
    private readonly windowMs = WINDOW_MS,
  ) {}

  private recent(key: string, now: number): number[] {
    const list = (this.failures.get(key) ?? []).filter((t) => now - t < this.windowMs)
    if (list.length === 0) this.failures.delete(key)
    else this.failures.set(key, list)
    return list
  }

  /** True once `max` wrong attempts happened within the window: even the right password is refused until it passes. */
  isLimited(key: string, now: number, max: number = this.max): boolean {
    return this.recent(key, now).length >= max
  }

  recordFailure(key: string, now: number): void {
    const list = this.recent(key, now)
    list.push(now)
    this.failures.set(key, list)
    // keep memory bounded when many addresses fail once
    if (this.failures.size > 5000) for (const k of [...this.failures.keys()]) this.recent(k, now)
  }

  clear(key: string): void {
    this.failures.delete(key)
  }
}

/** The caller's address as the hosting platform reports it; one shared bucket when there is none. */
export function clientIp(headers: { get(name: string): string | null }): string {
  const forwarded = headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  return forwarded || headers.get('x-real-ip')?.trim() || 'necunoscut'
}
