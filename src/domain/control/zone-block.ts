import type { Store } from '../store'
import { peopleOnGround } from '../structura/duty'
import type { Post } from '../structura/types'
import { type Zone, type PublicFact } from '../structura/zones'
import { isAll, type Scope } from './scope'
import { controlClock } from './state'
import { zoneParamOf } from '../structura/zone-geometry'
import { placesOf } from './zone-level'
import type { Telemetry } from './types'

export interface ZoneDepartment {
  id: string
  code: string
  name: string
  /** The head of the department, when the session may see that post; null otherwise. */
  head: { post_id: string; holder: string; title: string } | null
  /** On shift now at a place inside the zone (the people sent elsewhere are counted where they are). */
  on_shift: number
  /** Posts of the department that belong to places inside the zone, on shift or not. */
  posts: number
}

interface Counter {
  label: string
  value: string
  detail: string
}

/** What the control room shows while one zone is open: its numbers in place of the whole festival's, and the departments that work in it. */
export interface ZoneBlock {
  id: string
  /** What goes in the address. */
  param: string
  name: string
  type: string
  /** The work points inside the zone: the lists of the right column and the map keep these and dim the rest. */
  places: string[]
  /** For a crowd sector only: what the telemetry says (simulated). No figure at all for any other zone. */
  live: { people: number; capacity: number; fill: number } | null
  counters: { people: Counter; issues: Counter; on_shift: Counter }
  departments: ZoneDepartment[]
  /** No staff and no work point of ours stand in this zone (a car park, the camping). */
  no_posts: boolean
  public_facts: PublicFact[]
}

const pct = (n: number): string => `${Math.round(n * 100)}%`

/**
 * The zone block of a control view. People and departments are cut to the session's scope with the same set of posts the rest of the
 * screen uses; nothing about capacity or occupancy is made up for a zone the telemetry has no figure for.
 */
export function zoneBlock(store: Store, zone: Zone, now: Date, scope: Scope, t: Telemetry, openIssuesHere: number): ZoneBlock {
  const places = placesOf(store, zone)
  const here = new Set(places)
  const mine = (p: Post): boolean => isAll(scope) || scope.post_ids.has(p.id)
  const ground = peopleOnGround(store, controlClock(store, now), { real_now: now }).filter((g) => here.has(g.work_point_id) && mine(g.post))
  const byDepartment = new Map<string, { posts: number; on_shift: number }>()
  const row = (id: string) => byDepartment.get(id) ?? { posts: 0, on_shift: 0 }
  for (const p of store.posts.values()) {
    if (!p.department_id || !here.has(p.work_point_id) || !mine(p) || store.departments.get(p.department_id)?.enabled === false) continue
    byDepartment.set(p.department_id, { ...row(p.department_id), posts: row(p.department_id).posts + 1 })
  }
  for (const g of ground) if (g.post.department_id) byDepartment.set(g.post.department_id, { ...row(g.post.department_id), on_shift: row(g.post.department_id).on_shift + 1 })
  const heads = new Map<string, Post>()
  for (const p of store.posts.values()) if (p.level === 'sef_departament' && p.department_id) heads.set(p.department_id, p)
  const departments = [...byDepartment.entries()]
    .map(([id, n]): ZoneDepartment => {
      const d = store.departments.get(id)
      const head = heads.get(id)
      return { id, code: d?.code ?? id, name: d?.name ?? id, head: head && mine(head) ? { post_id: head.id, holder: head.holder, title: head.title } : null, on_shift: n.on_shift, posts: n.posts }
    })
    .sort((a, b) => b.on_shift - a.on_shift || a.code.localeCompare(b.code, 'en', { numeric: true }))
  const sector = zone.type === 'Sector' ? t.sectors.find((s) => s.id === zone.id) : undefined
  const live = sector ? { people: sector.people, capacity: sector.capacity, fill: sector.fill } : null
  return {
    id: zone.id,
    param: zoneParamOf(zone),
    name: zone.name,
    type: zone.type,
    places,
    live,
    counters: {
      people: live ? { label: 'Oameni în zonă', value: String(live.people), detail: `${pct(live.fill)} din capacitatea de ${live.capacity}` } : { label: 'Oameni în zonă', value: '-', detail: places.length === 0 ? 'capacitate nepublicată' : 'fără cifră pentru această zonă' },
      issues: { label: 'Probleme în zonă', value: String(openIssuesHere), detail: 'deschise acum, în partea ta' },
      on_shift: { label: 'De tură în zonă', value: String(ground.length), detail: isAll(scope) ? 'toate departamentele' : scope.label },
    },
    departments,
    no_posts: places.length === 0,
    public_facts: zone.public_facts,
  }
}
