import { createHmac, timingSafeEqual } from 'node:crypto'

/** Ten minutes. */
export const TOKEN_TTL_MS = 10 * 60 * 1000

const DEV_SECRET = 'scena-dev-queue-secret'

/**
 * The secret the tokens and the simulated codes are made with: SCENA_QUEUE_SECRET, or one derived from SCENA_SESSION_SECRET.
 * The built-in secret is public, so it is used only outside production; in production without either, nothing is signed.
 */
export function queueSecret(): string {
  const own = (process.env.SCENA_QUEUE_SECRET ?? '').trim()
  if (own !== '') return own
  const session = (process.env.SCENA_SESSION_SECRET ?? '').trim()
  if (session !== '') return createHmac('sha256', session).update('scena-queue').digest('hex')
  if (process.env.NODE_ENV === 'production') throw new Error('Lipsește SCENA_QUEUE_SECRET (sau SCENA_SESSION_SECRET).')
  return DEV_SECRET
}

function mac(sessionId: string, expiry: number): string {
  return createHmac('sha256', queueSecret()).update(`${sessionId}.${expiry}`).digest('hex')
}

/** `<expiry in ms>.<hmac-sha256 over session id and expiry>`. */
export function signToken(sessionId: string, expiresAt: Date): string {
  const expiry = expiresAt.getTime()
  return `${expiry}.${mac(sessionId, expiry)}`
}

export function verifyToken(token: string | null | undefined, sessionId: string | null | undefined, now: Date): boolean {
  if (!token || !sessionId) return false
  const dot = token.indexOf('.')
  if (dot < 1) return false
  const expiry = Number(token.slice(0, dot))
  if (!Number.isSafeInteger(expiry) || expiry <= now.getTime()) return false
  const given = Buffer.from(token.slice(dot + 1), 'utf8')
  const wanted = Buffer.from(mac(sessionId, expiry), 'utf8')
  return given.length === wanted.length && timingSafeEqual(given, wanted)
}
