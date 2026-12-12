import type { Store } from '../store'
import { headOf } from '../structura/builder/model'

const FIRST = ['Ana', 'Bogdan', 'Carmen', 'Dan', 'Elena', 'Florin', 'Gabriela', 'Horia', 'Irina', 'Radu', 'Sorina', 'Tudor']
/** Most heads the example lists: an import takes at most 500 rows, and the example must stay readable. */
const CAP = 90

/**
 * An example for the people step: the head of every department of the event's structure (by the code of the post), and one row that is wrong on
 * purpose (an address that is not one, a post that does not exist) so the preview shows how a bad row is refused. Invented names, `.test` addresses.
 * Empty when the event has no structure yet.
 */
export function sampleCsv(store: Store, lang: 'ro' | 'en' = 'ro'): string {
  const heads = [...store.departments.values()]
    .sort((a, b) => a.code.localeCompare(b.code))
    .map((d) => headOf(store.posts, d.id))
    .filter((p): p is NonNullable<typeof p> => !!p)
    .slice(0, CAP)
  if (heads.length === 0) return ''
  const en = lang === 'en'
  const rows = heads.map((p, i) => {
    const first = FIRST[i % FIRST.length]
    return en ? `${first} Example ${i + 1},${first.toLowerCase()}${i + 1}@example.test,Demo Company Ltd,${p.id}` : `${first} Exemplu ${i + 1},${first.toLowerCase()}${i + 1}@exemplu.test,Firma Demo SRL,${p.id}`
  })
  if (en) {
    rows.push('Wrong row,not-an-address,Demo Company Ltd,no-such-post')
    return ['name,e-mail,company,post code', ...rows].join('\n')
  }
  rows.push('Rând greșit,nu-e-o-adresa,Firma Demo SRL,cod-care-nu-exista')
  return ['nume,e-mail,firmă,cod post', ...rows].join('\n')
}
