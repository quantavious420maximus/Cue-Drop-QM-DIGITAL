import type { Store } from '../store'
import { EMPTY_OAMENI, type OameniState } from './types'

const KEY = 'state'
const SEQ = 'oameni_seq'

/** The people the organiser brought in. Reading never writes: a store without one reads as the empty state. */
export const oameniState = (store: Store): OameniState => store.oameni.get(KEY) ?? EMPTY_OAMENI

export const writeOameni = (store: Store, next: OameniState): void => void store.oameni.set(KEY, next)

export const patchOameni = (store: Store, patch: Partial<OameniState>): OameniState => {
  const next = { ...oameniState(store), ...patch }
  writeOameni(store, next)
  return next
}

/** `om-0001`, `inv-0002`, `acr-0003`: one counter, so ids never clash. */
export function nextOameniId(store: Store, prefix: 'om' | 'inv' | 'acr'): string {
  const n = (store.counters.get(SEQ) ?? 0) + 1
  store.counters.set(SEQ, n)
  return `${prefix}-${String(n).padStart(4, '0')}`
}

/** Plain text kept as plain text: line ends made spaces, control characters dropped, runs of blanks folded, trimmed. */
export const plain = (raw: unknown): string => (typeof raw === 'string' ? raw.replace(/[\u0000-\u001F\u007F]+/g, ' ').replace(/\s+/g, ' ').trim() : '')
