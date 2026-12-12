import type { EuView } from '../domain/teren/eu'
import { gql } from './control-client'

/** The phone page asks one read every few seconds; it never writes by asking. */
export const EU_POLL_MS = 3000
/** The page tells the server it is open, explicitly, this often. The server writes only when the stored beat is about 90 s old (or the post was not live), whatever is sent. */
export const HEARTBEAT_MS = 30_000

export interface Done {
  ok: boolean
  error: string | null
  /** The server's code for a refusal (`ALREADY_ANSWERED`, `NOT_WALKING`, ...). */
  code?: string | null
  data?: Record<string, unknown> | null
  /** The server could not be reached, or its answer never came back: nothing is known about the action. Never set together with `ok`. */
  network?: boolean
  /** With `network`: whether a request left the phone at all. `false` means it certainly did not arrive; `true` means it may have. */
  left?: boolean
}

type Errors = { code: string; message: string }[]
const FAILED = 'Nu s-a putut trimite. Încearcă din nou.'
/** A write that has not answered in this long is given up as a network failure (the request may still have arrived). */
export const WRITE_TIMEOUT_MS = 10_000
/** Answers of a proxy or a gateway on the way, not of the app: the app may or may not have seen the request. */
const ON_THE_WAY = new Set([408, 502, 503, 504])

/**
 * One write. It tells apart the three ways it can end: the server said yes, the server said no (with its code and its words), or the network
 * failed, in which case the answer is unknown and the caller must not show the action as done nor as refused.
 */
async function write(query: string, variables: Record<string, unknown>, key: string): Promise<Done> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, error: FAILED, network: true, left: false }
  const stop = new AbortController()
  const timer = setTimeout(() => stop.abort(), WRITE_TIMEOUT_MS)
  try {
    const res = await fetch('/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }), cache: 'no-store', signal: stop.signal })
    if (ON_THE_WAY.has(res.status)) return { ok: false, error: FAILED, network: true, left: true }
    if (!res.ok) return { ok: false, error: FAILED }
    const body = (await res.json()) as { data?: Record<string, { ok: boolean; data: Record<string, unknown> | null; user_errors: Errors } | null> | null; errors?: unknown[] }
    const r = body.errors && body.errors.length > 0 ? null : body.data?.[key]
    if (!r) return { ok: false, error: FAILED }
    return r.ok ? { ok: true, error: null, data: r.data } : { ok: false, error: r.user_errors[0]?.message ?? FAILED, code: r.user_errors[0]?.code ?? null }
  } catch {
    // the request was refused by the network, was cut on the way, or its answer could not be read
    return { ok: false, error: FAILED, network: true, left: true }
  } finally {
    clearTimeout(timer)
  }
}

export async function fetchEu(): Promise<EuView | null> {
  const v = (await gql<{ scena_eu: EuView | null }>('query ScenaEu { scena_eu }', {}))?.scena_eu
  return v && typeof v.at === 'string' && v.post ? v : null
}

export const beat = (): Promise<Done> => write('mutation ScenaBeat { scena_euHeartbeat { ok data user_errors { code message } } }', {}, 'scena_euHeartbeat')
export const accept = (id: string): Promise<Done> => write('mutation ScenaYes($id: String!) { scena_euAnswer(id: $id, answer: "primit") { ok data user_errors { code message } } }', { id }, 'scena_euAnswer')
export const refuse = (id: string, reason: string, text: string): Promise<Done> => write('mutation ScenaNo($id: String!, $reason: String, $text: String) { scena_euAnswer(id: $id, answer: "refuzat", reason: $reason, text: $text) { ok data user_errors { code message } } }', { id, reason, text }, 'scena_euAnswer')
export const arrived = (): Promise<Done> => write('mutation ScenaThere { scena_euArrive { ok data user_errors { code message } } }', {}, 'scena_euArrive')
export const report = (a: { kind: string; placeId: string | null; severity: number; note: string }): Promise<Done> =>
  write('mutation ScenaRep($kind: String!, $placeId: String, $severity: Int, $note: String) { scena_euReport(kind: $kind, placeId: $placeId, severity: $severity, note: $note) { ok data user_errors { code message } } }', a, 'scena_euReport')
