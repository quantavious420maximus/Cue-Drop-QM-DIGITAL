import { isAll, type Scope } from '../control/scope'
import { controlClock } from '../control/state'
import { holderName } from '../oameni/holder'
import type { Store } from '../store'
import { onDuty } from './duty'
import type { TeamDepartment, TeamDirection, TeamPerson, TeamSub, TeamTree } from './team-tree-view'
import type { Post } from './types'

const byId = (a: Post, b: Post): number => a.id.localeCompare(b.id, 'en', { numeric: true })

/**
 * The organisation as a family tree: directions, their departments, the two teams of each and every person, with the counts.
 * Reads only. The one rule of access is the scope's own: a person is in the tree when the scope holds that post (`post_ids`), exactly as
 * the explorer of Event Control decides, and a direction, a department or a team is there only as the path to a person the scope holds.
 * So the owner and the organiser get everything, a head of department gets its department alone, and nobody gets a name out of its reach.
 * A department that is switched off is left out, as everywhere else. `scope` null gives an empty tree.
 */
export function teamTree(store: Store, scope: Scope | null, now: Date): TeamTree {
  const empty: TeamTree = { whole: false, head: null, directions: [], people: 0, departments: 0, subs: 0 }
  if (!scope) return empty
  const whole = isAll(scope)
  const shift = new Set(onDuty(store, controlClock(store, now)).map((p) => p.id))
  const visible = (p: Post): boolean => whole || scope.post_ids.has(p.id)
  const person = (p: Post): TeamPerson => ({
    id: p.id,
    name: holderName(store, p.id).name,
    title: p.title,
    place: store.workPoints.get(p.work_point_id)?.display_name ?? p.work_point_id,
    on: shift.has(p.id),
    lead: p.level === 'sef_echipa',
  })

  const bySub = new Map<string, Post[]>()
  const heads = new Map<string, Post>()
  const directors = new Map<string, Post>()
  let general: Post | null = null
  for (const p of store.posts.values()) {
    if (!visible(p)) continue
    if (p.level === 'directie_generala') general = p
    if (p.level === 'director_directie' || p.level === 'directie_generala') directors.set(p.direction_id, p)
    if (p.subdepartment_id) bySub.set(p.subdepartment_id, [...(bySub.get(p.subdepartment_id) ?? []), p])
    else if (p.department_id && (p.level === 'sef_departament' || p.level === 'directie_generala')) heads.set(p.department_id, p)
  }

  const subsOf = new Map<string, TeamSub[]>()
  for (const s of [...store.subdepartments.values()].sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))) {
    const posts = (bySub.get(s.id) ?? []).sort((a, b) => Number(b.level === 'sef_echipa') - Number(a.level === 'sef_echipa') || byId(a, b))
    if (posts.length === 0) continue
    const people = posts.map(person)
    subsOf.set(s.department_id, [...(subsOf.get(s.department_id) ?? []), { id: s.id, name: s.name, lead: people.find((p) => p.lead) ?? null, people, on: people.filter((p) => p.on).length }])
  }

  const departmentsOf = new Map<string, TeamDepartment[]>()
  for (const d of [...store.departments.values()].sort((a, b) => a.code.localeCompare(b.code))) {
    if (!d.enabled) continue
    const head = heads.get(d.id)
    const subs = subsOf.get(d.id) ?? []
    if (!head && subs.length === 0) continue
    const people = (head ? 1 : 0) + subs.reduce((n, s) => n + s.people.length, 0)
    departmentsOf.set(d.direction_id, [...(departmentsOf.get(d.direction_id) ?? []), { id: d.id, code: d.code, name: d.name, head: head ? person(head) : null, subs, people }])
  }

  const directions: TeamDirection[] = []
  for (const d of [...store.directions.values()].sort((a, b) => a.nr - b.nr)) {
    const director = directors.get(d.id)
    const departments = departmentsOf.get(d.id) ?? []
    if (!director && departments.length === 0) continue
    // the general director is the head of the first department too: counted once, there
    const extra = director && director.level === 'director_directie' ? 1 : 0
    directions.push({ id: d.id, nr: d.nr, name: d.name, mandate: d.mandate, head: director ? person(director) : null, departments, people: extra + departments.reduce((n, x) => n + x.people, 0) })
  }

  const all = directions.flatMap((d) => d.departments)
  return {
    whole,
    head: general ? person(general) : null,
    directions,
    people: directions.reduce((n, d) => n + d.people, 0),
    departments: all.length,
    subs: all.reduce((n, d) => n + d.subs.length, 0),
  }
}
