import type { Store } from '../store'
import { EMPTY_TEREN, type TerenState } from './types'

const KEY = 'state'
const SEQ = 'teren_seq'

/** The state of the people on the ground. Reading never writes: a store without one reads as the empty state. */
export const terenState = (store: Store): TerenState => store.teren.get(KEY) ?? EMPTY_TEREN

export const writeTeren = (store: Store, next: TerenState): void => void store.teren.set(KEY, next)

export const patchTeren = (store: Store, patch: Partial<TerenState>): TerenState => {
  const next = { ...terenState(store), ...patch }
  writeTeren(store, next)
  return next
}

/** `cerere-0001`, `raport-0002`, `anunt-0003`, `link-0004`: one counter, so ids never clash. */
export function nextTerenId(store: Store, prefix: string): string {
  const n = (store.counters.get(SEQ) ?? 0) + 1
  store.counters.set(SEQ, n)
  return `${store.eventId ? `${store.eventId}-` : ''}${prefix}-${String(n).padStart(4, '0')}`
}

export const MIN = 60_000
export const HOUR = 60 * MIN

/** Plain text kept as plain text: line ends made `\n`, control characters dropped, trimmed. */
export const plain = (raw: unknown): string => (typeof raw === 'string' ? raw.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim() : '')
