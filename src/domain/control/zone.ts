import { onDuty } from '../structura/duty'
import type { Store } from '../store'
import { type Zone, workPointsIn, zonesOf } from '../structura/zones'
import { controlClock } from './state'
import { isAll, issueInScope, scopeIssues, type Scope } from './scope'
import { issuesAt } from './issues'
import { telemetryTrace } from './telemetry'

export interface ZonePerson {
  post_id: string
  title: string
  holder: string
  department: string
  work_point: string
}

export interface ZoneView {
  zone: Zone
  /** The people on shift at the work points inside the zone, for the session's scope only. */
  people: ZonePerson[]
  /** Open issues at the work points inside the zone, for the session's scope only. */
  issues: { key: string; headline: string; severity: 1 | 2 | 3; work_point_id: string }[]
  /** The same places' issues that are somebody else's, as the muted lines of the control room. */
  muted: string[]
  /** For a crowd sector only: what the telemetry says (simulated). */
  live: { people: number; capacity: number; fill: number } | null
  /** No staff and no work point of ours stand in this zone (a car park, the camping): nothing to list, and no figure is made up. */
  no_posts: boolean
  /** What the organisers made public about the zone, with the source of each. */
  public_facts: Zone['public_facts']
}

/**
 * What a zone shows when it is selected: its name and type, who is on shift at the work points inside it and which issues are open there.
 * People and issues go through the same scope predicate as the rest of the control room, so a session below the top sees only its own.
 * Nothing about capacity or occupancy is added for a zone that has no figure in the data.
 */
export function zoneView(store: Store, zoneId: string, now: Date, scope: Scope): ZoneView | null {
  const zone = zonesOf(store).find((z) => z.id === zoneId)
  if (!zone) return null
  const points = workPointsIn(store, zone)
  const ids = new Set(points.map((p) => p.id))
  const posts = onDuty(store, controlClock(store, now)).filter((p) => ids.has(p.work_point_id) && (isAll(scope) || scope.post_ids.has(p.id)))
  const trace = telemetryTrace(store, now)
  const all = issuesAt(store, now, trace).filter((i) => ids.has(i.work_point_id))
  const split = scopeIssues(store, scope, all)
  const sector = trace[trace.length - 1].sectors.find((s) => s.id === zone.id)
  return {
    zone,
    people: posts.map((p) => ({ post_id: p.id, title: p.title, holder: p.holder, department: store.departments.get(p.department_id ?? '')?.name ?? '', work_point: store.workPoints.get(p.work_point_id)?.display_name ?? p.work_point_id })).sort((a, b) => a.post_id.localeCompare(b.post_id, 'en', { numeric: true })),
    issues: split.visible.filter((i) => isAll(scope) || issueInScope(scope, i)).map((i) => ({ key: i.key, headline: i.headline, severity: i.severity, work_point_id: i.work_point_id })),
    muted: split.muted.map((m) => m.text),
    live: sector ? { people: sector.people, capacity: sector.capacity, fill: sector.fill } : null,
    no_posts: points.length === 0,
    public_facts: zone.public_facts,
  }
}
