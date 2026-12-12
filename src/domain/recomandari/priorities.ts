import { append } from '../journal'
import type { Store } from '../store'
import type { Result } from '../types'
import { GAPS, type Gap, type Priority } from './types'

const MAX_WEIGHT = 100
const MAX_NOTE = 200

const DEFAULT = (gap: Gap): Priority => ({ gap, weight: 1, note: '', active: true })

/** One row per gap, in the fixed order. Default: all active, equal weight. */
export function getPriorities(store: Store): Priority[] {
  return GAPS.map((g) => store.priorities.get(g) ?? DEFAULT(g))
}

const fail = (message: string): Result<Priority[]> => ({ ok: false, errors: [{ code: 'BAD_PRIORITY', message }] })

/** Changes the rows given; the others stay as they are. Nothing is stored when any row is invalid. */
export function setPriorities(store: Store, input: Priority[], now: Date): Result<Priority[]> {
  const seen = new Set<string>()
  for (const p of input) {
    if (!GAPS.includes(p.gap)) return fail(`Golul „${String(p.gap)}” nu există.`)
    if (seen.has(p.gap)) return fail('Fiecare gol poate apărea o singură dată.')
    seen.add(p.gap)
    if (!Number.isInteger(p.weight) || p.weight < 0 || p.weight > MAX_WEIGHT) return fail(`Ponderea trebuie să fie un număr întreg de la 0 la ${MAX_WEIGHT}.`)
    if (typeof p.note !== 'string' || p.note.length > MAX_NOTE) return fail(`Nota poate avea cel mult ${MAX_NOTE} de caractere.`)
    if (typeof p.active !== 'boolean') return fail('Starea trebuie să fie activ sau oprit.')
  }
  for (const p of input) store.priorities.set(p.gap, { gap: p.gap, weight: p.weight, note: p.note.trim(), active: p.active })
  append(store, { type: 'priorities.changed', actor: 'organizator:demo', subject: 'priorities', data: { priorities: input.map((p) => ({ gap: p.gap, weight: p.weight, active: p.active })) }, synthetic: false }, now)
  return { ok: true, value: getPriorities(store) }
}
