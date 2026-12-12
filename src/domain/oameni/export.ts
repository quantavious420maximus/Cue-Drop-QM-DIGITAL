import { toCsv, type Cell } from '../bani/csv'
import type { Store } from '../store'
import { statusOf } from './people'
import { allowsPerson, type PeopleScope } from './scope'
import { oameniState } from './state'
import type { PersonStatus } from './types'

/** The state of a person in the file, in plain words (the file has no language switch: Romanian, like the other exports). */
const STATUS_WORD: Record<PersonStatus, string> = { fara_post: 'fără post', pe_post: 'pe post', invitat: 'invitat', activ: 'activ', revocat: 'revocat' }

export const PEOPLE_COLUMNS = ['Nume', 'E-mail', 'Telefon', 'Firmă', 'Cod post', 'Post', 'Departament', 'Stare', 'Adăugat la', 'Adăugat de', 'Sursa'] as const

/** The people table as a file: everybody the scope may see, one row each, in the order they were added. The same reach as the page, never wider. */
export function peopleCsv(store: Store, scope: PeopleScope, now: Date): { filename: string; body: string } {
  const state = oameniState(store)
  const rows: Cell[][] = state.people
    .filter((p) => allowsPerson(store, scope, p))
    .map((p) => [
      p.name,
      p.email,
      p.phone,
      p.firm,
      p.post_id,
      p.post_id ? (store.posts.get(p.post_id)?.title ?? null) : null,
      p.department_id ? (store.departments.get(p.department_id)?.name ?? null) : null,
      STATUS_WORD[statusOf(state, p, now)],
      p.added_at,
      p.added_by,
      p.source === 'csv' ? 'CSV' : 'de mână',
    ])
  return { filename: 'scena-oameni.csv', body: toCsv(PEOPLE_COLUMNS, rows) }
}

