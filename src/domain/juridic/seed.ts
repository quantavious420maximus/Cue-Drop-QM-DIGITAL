import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { confirmRule, ingestCandidates } from './ingest'
import { extractCandidates } from './pattern-extractor'
import type { Store } from '../store'

export const SEED_DOCS = [
  { name: 'Regulamentul Festivalului Marea Albastră 2027', file: 'regulament-festival.txt' },
  { name: 'Regulamentul campaniei Valul de Vară', file: 'regulament-campanie.txt' },
] as const

/** Loads the two invented documents (dataset 'inventat') and confirms their rules as `seed`. Idempotent. */
export function seedJuridic(store: Store, now: Date): void {
  if (store.documents.size > 0) return
  for (const d of SEED_DOCS) {
    const text = readFileSync(join(process.cwd(), 'seed', 'docs', d.file), 'utf8')
    const r = ingestCandidates(store, { name: d.name, text, dataset: 'inventat' }, extractCandidates(text), now)
    if (!r.ok) throw new Error(`Seed ${d.file}: ${r.errors[0].message}`)
    for (const rule of r.value.accepted) confirmRule(store, rule.id, 'seed', now)
  }
}
