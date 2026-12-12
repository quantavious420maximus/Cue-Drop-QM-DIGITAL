import { createHash, timingSafeEqual } from 'node:crypto'

/** Compares two secrets in constant time: both are hashed first, so their lengths do not show. */
export function secretsMatch(given: string, expected: string): boolean {
  const a = createHash('sha256').update(given).digest()
  const b = createHash('sha256').update(expected).digest()
  return timingSafeEqual(a, b)
}

/** The token of `Authorization: Bearer <token>`, or null. */
export function bearerToken(header: string | null): string | null {
  const m = /^Bearer\s+(\S+)$/i.exec(header ?? '')
  return m ? m[1] : null
}
