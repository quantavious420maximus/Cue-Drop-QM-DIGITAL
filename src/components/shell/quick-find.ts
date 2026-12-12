import { canView, type Access } from '../../domain/acces/access'
import { partnerPlaces } from '../../domain/bani/partners'
import { isAll, scopeForAccess } from '../../domain/control/scope'
import { placesOf, resolveLevel, zoneAllowed, zoneByParam, zoneParamOf } from '../../domain/control/zone-level'
import { inScope } from '../../domain/dosar/access'
import { contractRecords } from '../../domain/dosar/contracts'
import { employeeOf } from '../../domain/dosar/employee'
import type { Store } from '../../domain/store'
import { decisionsOf } from '../../domain/structura/decisions'
import { fold, search, SEARCH_MIN } from '../../domain/structura/search'
import { zonesOf } from '../../domain/structura/zones'
import { FIND_PER_KIND, FIND_MAX_TEXT, type FindGroup, type FindHit, type FindKind } from './quick-find-shared'
export * from './quick-find-shared'

/** The decisions page lists the newest hundred: an older one has no row to land on. */
const DECISIONS_LISTED = 100


const take = <T>(rows: Iterable<T>, hit: (row: T) => FindHit | null): FindHit[] => {
  const out: FindHit[] = []
  for (const row of rows) {
    const h = hit(row)
    if (h) out.push(h)
    if (out.length >= FIND_PER_KIND) break
  }
  return out
}

/**
 * What a session finds by a name, cut to what the same session may open: every kind is behind the rule of the page its results open
 * (`canView` and the scope of the session, the same ones the pages ask), and every single result is checked the way its page checks the record.
 * A session with no scope (a fan, an artist, the team, nobody) finds nothing. A text shorter than two characters finds nothing.
 */
export function quickFind(store: Store, access: Access | null | undefined, text: string, now: Date): FindGroup[] {
  if (!access) return []
  const q = fold(String(text ?? '').trim().slice(0, FIND_MAX_TEXT))
  if (q.length < SEARCH_MIN) return []
  const scope = scopeForAccess(store, access, now)
  if (!scope) return []
  const has = (...words: (string | null | undefined)[]): boolean => fold(words.filter(Boolean).join(' ')).includes(q)
  const may = (page: 'oameni' | 'harta' | 'control' | 'bani'): boolean => canView(store, access, { page }, now)
  const groups: FindGroup[] = []
  const add = (kind: FindKind, hits: FindHit[]): void => {
    if (hits.length > 0) groups.push({ kind, hits })
  }
  // the posts of a department that is switched off are not on the ground: the structure's own search leaves them out, and so does this one
  const posts = [...store.posts.values()].filter((p) => store.departments.get(p.department_id ?? '')?.enabled !== false)

  // people: the record page of a person (`/consola/oameni/<post>`), which asks the people rule and then that the person is in the session's part
  if (may('oameni')) {
    add('person', take(posts, (p) => {
      if (!has(p.holder)) return null
      const rec = employeeOf(store, p.id)
      if (!rec || rec.name.trim() === '' || !inScope(store, scope, 'person', rec as unknown as Record<string, unknown>)) return null
      return { kind: 'person', id: p.id, title: rec.name, note: rec.post_title, href: `/consola/oameni/${encodeURIComponent(p.id)}` }
    }))
  }

  // posts and decisions: pages of the organiser's console alone
  if (may('harta')) {
    add('post', take(posts, (p) => (has(p.title) ? { kind: 'post', id: p.id, title: p.title, note: store.workPoints.get(p.work_point_id)?.display_name ?? '', href: `/consola/post/${encodeURIComponent(p.id)}` } : null)))
  }

  // departments: the structure's own search, then the rule of the department's home, one department at a time
  add('department', take(search(store, q).departments, (d) => (canView(store, access, { page: 'departament', id: d.id }, now) ? { kind: 'department', id: d.id, title: d.name, note: d.code, href: `/consola/departament/${encodeURIComponent(d.id)}` } : null)))

  // places of the map: Event Control at the level of the place or of the zone, only where the address would really open that level for this session
  if (may('control')) {
    const places = take([...store.workPoints.values()].sort((a, b) => a.display_name.localeCompare(b.display_name, 'ro', { numeric: true })), (w) => {
      if (!has(w.display_name, w.name)) return null
      if (!isAll(scope) && !scope.work_point_ids.has(w.id)) return null
      const level = resolveLevel(store, scope, { loc: w.id })
      if (level.loc?.id !== w.id) return null
      const zona = level.zone ? `zona=${encodeURIComponent(zoneParamOf(level.zone))}&` : ''
      return { kind: 'place', id: w.id, title: w.display_name, note: level.zone?.name ?? '', href: `/control?${zona}loc=${encodeURIComponent(w.id)}` }
    })
    const zones = take(zonesOf(store), (z) => {
      if (!has(z.name) || !zoneByParam(store, z.id) || !zoneAllowed(store, scope, z)) return null
      // a zone a post session enters must hold a place of its own, so the level is its to open and not only a fallback
      if (!isAll(scope) && !placesOf(store, z).some((id) => scope.work_point_ids.has(id))) return null
      return { kind: 'place', id: z.id, title: z.name, note: z.type, href: `/control?zona=${encodeURIComponent(zoneParamOf(z))}` }
    })
    add('place', [...places, ...zones.filter((z) => !places.some((p) => p.id === z.id))].slice(0, FIND_PER_KIND))
  }

  // contracts: the page of one contract asks the people rule and then that the contract's accounts are the session's to see
  if (may('oameni')) {
    add('contract', take(contractRecords(store), (c) => {
      const firm = store.firms.get(c.firm_id)?.name ?? ''
      if (!has(c.number, firm, c.subject)) return null
      if (!inScope(store, scope, 'contract', c as unknown as Record<string, unknown>)) return null
      return { kind: 'contract', id: c.id, title: `${c.number} · ${firm || c.firm_id}`, note: c.subject, href: `/consola/contracte/${encodeURIComponent(c.id)}` }
    }))
  }

  // partners: the money rule, and the places the partners page lists
  if (may('bani')) {
    add('partner', take(partnerPlaces(store), (w) => (has(w.display_name) ? { kind: 'partner', id: w.id, title: w.display_name, note: '', href: `/consola/parteneri/${encodeURIComponent(w.id)}` } : null)))
  }

  if (may('harta')) {
    add('decision', take(decisionsOf(store, { limit: DECISIONS_LISTED }), (d) => (has(d.what) ? { kind: 'decision', id: d.id, title: d.what, note: store.workPoints.get(d.where_work_point_id)?.display_name ?? '', href: `/consola/decizii#${encodeURIComponent(d.id)}` } : null)))
  }

  return groups
}
