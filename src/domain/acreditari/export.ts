import { toCsv, type Cell } from '../bani/csv'
import type { PeopleScope } from '../oameni/scope'
import type { Store } from '../store'
import { accreditationRows } from './view'

const STATE_WORD = { activa: 'activă', retrasa: 'retrasă', expirata: 'expirată', inca_nevalabila: 'încă nevalabilă' } as const
const TYPE_WORD = { staff: 'staff', artist: 'artist', partener: 'partener', presa: 'presă', fan: 'fan Frontrow (demo)' } as const

export const ACCREDITATION_COLUMNS = ['Persoană', 'Tip', 'Cod post', 'Post', 'Departament', 'Zone permise', 'Valabilă de la', 'Valabilă până la', 'Stare', 'Înăuntru acum', 'Ultima poartă', 'Sfârșit de cod', 'Emisă la', 'Emisă de'] as const

/** The accreditations table as a file, for the same people the page shows. The code is never in it, only its last four characters. */
export function acreditariCsv(store: Store, scope: PeopleScope, now: Date): { filename: string; body: string } {
  const rows: Cell[][] = accreditationRows(store, scope, now).map((r) => [
    r.person,
    TYPE_WORD[r.type],
    r.post_id,
    r.post,
    r.department,
    r.zones.map((z) => z.name).join(', '),
    r.valid_from,
    r.valid_until,
    STATE_WORD[r.state],
    r.inside ? 'da' : 'nu',
    r.last_gate,
    r.code_tail,
    r.issued_at,
    r.issued_by,
  ])
  return { filename: 'scena-acreditari.csv', body: toCsv(ACCREDITATION_COLUMNS, rows) }
}
