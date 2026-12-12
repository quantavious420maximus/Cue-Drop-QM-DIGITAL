import { sign, signatureOk } from '../acces/crypto'
import type { AttemptWindow } from './state'

/** The failed entry tries of one browser, kept in a signed cookie so the browser cannot reset or forge its own count: `<start>.<count>.<expiry>.<hmac>`. */
export const TRIES_TTL_SECONDS = 60 * 60

const signed = (secret: string, head: string): Promise<string> => sign(secret, `frontrow-tries|${head}`)

export async function signTries(secret: string, w: AttemptWindow, nowSeconds: number): Promise<string> {
  const head = `${w.start}.${w.count}.${nowSeconds + TRIES_TTL_SECONDS}`
  return `${head}.${await signed(secret, head)}`
}

/** The window the cookie holds, or a fresh one when it is missing, damaged, forged or expired. */
export async function verifyTries(secret: string, value: string | undefined, nowSeconds: number): Promise<AttemptWindow> {
  const fresh: AttemptWindow = { start: 0, count: 0 }
  const parts = (value ?? '').split('.')
  if (parts.length !== 4) return fresh
  const [start, count, expiry, given] = parts
  const s = Number(start)
  const n = Number(count)
  const e = Number(expiry)
  if (![s, n, e].every(Number.isSafeInteger) || n < 0) return fresh
  if (!(await signatureOk(secret, `frontrow-tries|${start}.${count}.${expiry}`, given))) return fresh
  return e > nowSeconds ? { start: s, count: n } : fresh
}
