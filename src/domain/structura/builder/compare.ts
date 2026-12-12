import type { Contract, Firm } from '../../financiar/types'
import type { StructureStore } from './model'

export interface Counts {
  departments: number
  subdepartments: number
  posts: number
}

export interface Comparison {
  totals: { label: string; active: number; draft: number }[]
  directions: { id: string; name: string; active: Counts; draft: Counts | null }[]
  departments: { only_active: string[]; only_draft: string[]; renamed: { id: string; from: string; to: string }[] }
  places: { kind: string; active: number; draft: number }[]
  posts: { only_active: number; only_draft: number; retitled: number; moved: number }
  /** Contracts and firms whose managing department does not exist in the draft: they would drop out of the picture. */
  affected: { contracts: { count: number; names: string[] }; firms: { count: number; names: string[] } }
}

/** The accounts the comparison also looks at; a real `Store` has both collections. */
export interface AccountsLike {
  firms: Iterable<Firm>
  contracts: Iterable<Contract>
}

const countsOf = (s: StructureStore, directionId: string): Counts => ({
  departments: [...s.departments.values()].filter((d) => d.direction_id === directionId).length,
  subdepartments: [...s.subdepartments.values()].filter((x) => s.departments.get(x.department_id)?.direction_id === directionId).length,
  posts: [...s.posts.values()].filter((p) => p.direction_id === directionId).length,
})

const cap = (xs: string[], n = 40): string[] => (xs.length <= n ? xs : [...xs.slice(0, n), `… și încă ${xs.length - n}`])

/** The active structure against a draft, in counts and in the names that differ. Reads both; changes neither. */
export function compareStructures(active: StructureStore, draft: StructureStore, accounts: AccountsLike = { firms: [], contracts: [] }): Comparison {
  const kinds = new Map<string, { active: number; draft: number }>()
  for (const w of active.workPoints.values()) (kinds.get(w.kind) ?? kinds.set(w.kind, { active: 0, draft: 0 }).get(w.kind)!).active++
  for (const w of draft.workPoints.values()) (kinds.get(w.kind) ?? kinds.set(w.kind, { active: 0, draft: 0 }).get(w.kind)!).draft++
  const posts = { only_active: 0, only_draft: 0, retitled: 0, moved: 0 }
  for (const p of active.posts.values()) {
    const q = draft.posts.get(p.id)
    if (!q) posts.only_active++
    else if (q.title !== p.title) posts.retitled++
    else if (q.boss_id !== p.boss_id || q.subdepartment_id !== p.subdepartment_id) posts.moved++
  }
  for (const p of draft.posts.values()) if (!active.posts.has(p.id)) posts.only_draft++
  const firmName = new Map<string, string>()
  const lostFirms = [...accounts.firms].filter((f) => !draft.departments.has(f.department_id))
  for (const f of accounts.firms) firmName.set(f.id, f.name)
  const lostContracts = [...accounts.contracts].filter((c) => !draft.departments.has(c.department_id))
  const name = (d: { code: string; name: string }): string => `${d.code} · ${d.name}`
  return {
    totals: [
      { label: 'Direcții', active: active.directions.size, draft: draft.directions.size },
      { label: 'Departamente', active: active.departments.size, draft: draft.departments.size },
      { label: 'Subdepartamente', active: active.subdepartments.size, draft: draft.subdepartments.size },
      { label: 'Posturi', active: active.posts.size, draft: draft.posts.size },
      { label: 'Puncte de lucru', active: active.workPoints.size, draft: draft.workPoints.size },
    ],
    directions: [...active.directions.values()].sort((a, b) => a.nr - b.nr).map((d) => ({ id: d.id, name: d.name, active: countsOf(active, d.id), draft: draft.directions.has(d.id) ? countsOf(draft, d.id) : null })),
    departments: {
      only_active: cap([...active.departments.values()].filter((d) => !draft.departments.has(d.id)).sort((a, b) => a.code.localeCompare(b.code)).map(name)),
      only_draft: cap([...draft.departments.values()].filter((d) => !active.departments.has(d.id)).sort((a, b) => a.code.localeCompare(b.code)).map(name)),
      renamed: [...draft.departments.values()].flatMap((d) => (active.departments.get(d.id) && active.departments.get(d.id)!.name !== d.name ? [{ id: d.id, from: active.departments.get(d.id)!.name, to: d.name }] : [])),
    },
    places: [...kinds.entries()].map(([kind, v]) => ({ kind, ...v })).sort((a, b) => a.kind.localeCompare(b.kind)),
    posts,
    affected: {
      contracts: { count: lostContracts.length, names: cap(lostContracts.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true })).map((c) => `${firmName.get(c.firm_id) ?? c.firm_id} · ${c.subject}`)) },
      firms: { count: lostFirms.length, names: cap(lostFirms.sort((a, b) => a.name.localeCompare(b.name, 'ro')).map((f) => f.name)) },
    },
  }
}

