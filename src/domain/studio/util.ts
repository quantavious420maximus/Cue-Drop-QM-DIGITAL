import type { Store } from '../store'
import type { Result } from './types'

export const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

/** `prefix-0001`: the next id of a kind, counted in the store so a restart does not repeat one. */
export function nextId(store: Store, counter: string, prefix: string): string {
  const n = (store.counters.get(counter) ?? 0) + 1
  store.counters.set(counter, n)
  return `${prefix}-${String(n).padStart(4, '0')}`
}

/** A reason or a short text: control characters out, trimmed, between 1 and `max` characters. */
export function cleanReason(raw: unknown, max = 300): Result<string> {
  const text = typeof raw === 'string' ? raw.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim() : ''
  if (text === '') return fail('EMPTY', 'Textul e gol.')
  if (text.length > max) return fail('TOO_LONG', `Textul are peste ${max} de caractere.`)
  return { ok: true, value: text }
}
