import { sign, signatureOk, toBase64Url, fromBase64Url } from '../acces/crypto'

/** A heavy action waiting for „Da”. It travels to the browser and back, signed, so it can neither be forged nor used by another session or after a while. */
export interface Pending {
  /** Who it was asked by: `owner` or `<role>:<sub>`. */
  who: string
  tool: string
  input: Record<string, unknown>
  /** What „Confirmi?” asked, in words. */
  prompt: string
  /** Expiry, ms since epoch. */
  exp: number
}

/** How long a „Confirmi?” stays open. */
export const CONFIRM_TTL_MS = 2 * 60 * 1000

const PREFIX = 'qm-confirma|'

export async function signPending(secret: string, p: Pending): Promise<string> {
  const body = toBase64Url(new TextEncoder().encode(JSON.stringify(p)))
  return `${body}.${await sign(secret, PREFIX + body)}`
}

/** A genuine, unexpired „Confirmi?” of this session. `sig` is its signature: what the store remembers to refuse a second use. */
export type ReadPending = Pending & { sig: string }

/**
 * Valid by itself, on any server instance: the signature, the expiry and the session it was made for are all in the token. That it is used
 * only once is the store's business (`usedKey`), recorded in the same save as the action.
 */
export async function readPending(secret: string, token: string | null | undefined, who: string, nowMs: number): Promise<ReadPending | null> {
  if (!token || token.length > 4000) return null
  const dot = token.indexOf('.')
  if (dot < 1) return null
  const body = token.slice(0, dot)
  const sig = token.slice(dot + 1)
  if (!(await signatureOk(secret, PREFIX + body, sig))) return null
  const text = fromBase64Url(body)
  if (!text) return null
  try {
    const p = JSON.parse(text) as Pending
    if (typeof p.who !== 'string' || typeof p.tool !== 'string' || typeof p.exp !== 'number' || typeof p.input !== 'object' || p.input === null) return null
    return p.who === who && p.exp > nowMs ? { ...p, sig } : null
  } catch {
    return null
  }
}

/** What a person said when asked „Confirmi?”: yes, no, or something else (which cancels it and is taken as a new request). */
export function answerTo(text: string): 'da' | 'nu' | 'altceva' {
  const t = text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]+/g, ' ').trim()
  // a yes is short: a longer sentence is a new request that merely starts with „da”
  if (/\d/.test(text) || t.split(' ').filter(Boolean).length > 4) return 'altceva'
  if (/^(da|confirm|confirmat|confirmare|sigur|ok|okay|bine|fa o|fa-o|executa|hai|mergi|asa|da confirm|da te rog|da va rog|sigur ca da|yes|yeah|yep|sure|confirmed|go ahead|do it|yes confirm|yes please)( te rog| va rog| please| confirm)?$/.test(t) && !/\b(nu|no|not|dont|don t)\b/.test(t)) return 'da'
  if (/^(nu|anuleaza|stop|renunt|lasa|lasa ca|nu mai|niciodata|no|nope|cancel|dont|don t|do not|never|forget it)\b/.test(t)) return 'nu'
  return 'altceva'
}

const MARK = 'qm:'

/** The key under which the store remembers that a „Confirmi?” was used (its value is when it stops mattering, ms since epoch). */
export const usedKey = (sig: string): string => `${MARK}used:${sig}`

/** The key under which the store remembers that one tool call of one turn was executed. */
export const callKey = (turnId: string, callId: string): string => `${MARK}call:${turnId}:${callId}`

/** How long a mark is kept: past this nobody can use the token any more (it expired) and no turn is still running. */
export const MARK_TTL_MS = CONFIRM_TTL_MS + 8 * 60 * 1000

/** Writes a mark and drops the ones that no longer matter, so the counters stay a handful of entries. */
export function remember(counters: { set(k: string, v: number): unknown; delete(k: string): boolean; entries(): IterableIterator<[string, number]> }, key: string, nowMs: number): void {
  for (const [k, until] of [...counters.entries()]) if (k.startsWith(MARK) && until <= nowMs) counters.delete(k)
  counters.set(key, nowMs + MARK_TTL_MS)
}
