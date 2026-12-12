import type { Store } from '../store'
import { peopleOnGround } from './duty'
import { CENTRAL_ID } from './layout'
import { currentLayout, type LayoutId } from './layouts'
import { fencesOf, zonesOf, type FenceSegment, type Zone } from './zones'
import type { WorkPoint, WorkPointKind } from './types'
import { workPointBadges } from './workpoint-view'

export interface MapWorkPoint {
  id: string
  kind: WorkPointKind
  name: string
  display_name: string
  x: number
  z: number
  /** For a sector: the zone it covers. */
  rect?: WorkPoint['rect']
  /** For a stage: which way its front looks, and how big it is. */
  facing?: WorkPoint['facing']
  size?: WorkPoint['size']
  /** Open signals and tasks about it. */
  signals: number
  tasks: number
  total: number
  /** The people on duty there now (always 0 for the command building: its posts are listed in its panel, not on the ground). */
  on_duty: number
  /** How many posts the work point has in the structure, on duty or not. */
  posts: number
}

export interface MapPerson {
  post_id: string
  holder: string
  title: string
  department_id: string
  department_code: string
  department_name: string
  work_point_id: string
  /** Set when the person is not at their own place (Event Control sent them elsewhere): the place their post belongs to, where the map shows the gap. */
  home_work_point_id?: string
  /** False for the people of the other departments while one department is picked: they are drawn dimmed. */
  lit: boolean
  /** Set while the person walks to a place Event Control sent them to (or back): where they set off from, and when they set off and arrive (ISO). */
  moving_from?: string
  left_at?: string
  arrives_at?: string
}

export interface MapDepartment {
  id: string
  code: string
  name: string
  /** People of this department on the ground now. */
  on_ground: number
}

export interface MapData {
  /** The moment the picture is of, ISO. */
  at: string
  /** The ground layout the work points are on; it says what decor surrounds the ground. */
  layout: LayoutId
  /** The named areas that can be hovered and selected (static for a layout). */
  zones: Zone[]
  /** The fences, as short pieces (static for a layout). */
  fences: FenceSegment[]
  work_points: MapWorkPoint[]
  /** Everyone on duty outside the command building. */
  people: MapPerson[]
  /** The departments that have people on the ground now, for the picker. */
  departments: MapDepartment[]
  /** The department picked, or null for all. */
  department_id: string | null
  department_name: string | null
  /** For the picked department: how many people it has at each work point, most first. Empty when none is picked. */
  by_work_point: { work_point_id: string; display_name: string; count: number }[]
  /** The posts at the command building (they never appear on the ground). */
  central_posts: number
}

/**
 * Everything the map of the ground needs, and nothing else: the work points with their positions and badges, the people on duty
 * as one row each, the departments for the picker. A map of any kind (the top view now, a 3D one next) draws from this alone and
 * opens the same panels. About 140 rows of people, never the 959 posts.
 */
export function mapData(store: Store, now: Date, filter: { department_id?: string | null; /** Only these posts are lit (a session below the top). */ post_ids?: ReadonlySet<string>; /** The moment the walks of the people sent are read at, when it is not `now`. */ real_now?: Date } = {}): MapData {
  const picked = filter.department_id && store.departments.has(filter.department_id) ? filter.department_id : null
  const badges = workPointBadges(store, now)
  const ground = peopleOnGround(store, now, filter.real_now ? { real_now: filter.real_now } : {})
  const onDuty = new Map<string, number>()
  const perDepartment = new Map<string, number>()
  for (const g of ground) {
    onDuty.set(g.work_point_id, (onDuty.get(g.work_point_id) ?? 0) + 1)
    if (g.post.department_id) perDepartment.set(g.post.department_id, (perDepartment.get(g.post.department_id) ?? 0) + 1)
  }
  const posts = new Map<string, number>()
  for (const p of store.posts.values()) posts.set(p.work_point_id, (posts.get(p.work_point_id) ?? 0) + 1)

  const people: MapPerson[] = []
  for (const g of ground) {
    const department = g.post.department_id ? store.departments.get(g.post.department_id) : undefined
    if (!department) continue
    people.push({
      post_id: g.post.id,
      holder: g.post.holder,
      title: g.post.title,
      department_id: department.id,
      department_code: department.code,
      department_name: department.name,
      work_point_id: g.work_point_id,
      ...(g.post.work_point_id !== g.work_point_id ? { home_work_point_id: g.post.work_point_id } : {}),
      lit: (picked === null || department.id === picked) && (filter.post_ids === undefined || filter.post_ids.has(g.post.id)),
      ...(g.moving_from ? { moving_from: g.moving_from, ...(g.left_at ? { left_at: g.left_at } : {}), ...(g.arrives_at ? { arrives_at: g.arrives_at } : {}) } : {}),
    })
  }

  const counts = new Map<string, number>()
  if (picked) for (const g of ground) if (g.post.department_id === picked) counts.set(g.work_point_id, (counts.get(g.work_point_id) ?? 0) + 1)

  return {
    at: now.toISOString(),
    layout: currentLayout(store),
    zones: zonesOf(store),
    fences: fencesOf(store),
    work_points: [...store.workPoints.values()].map((w) => {
      const b = badges.get(w.id) ?? { signals: 0, tasks: 0, total: 0 }
      return { id: w.id, kind: w.kind, name: w.name, display_name: w.display_name, x: w.x, z: w.z, ...(w.rect ? { rect: w.rect } : {}), ...(w.facing ? { facing: w.facing } : {}), ...(w.size ? { size: w.size } : {}), signals: b.signals, tasks: b.tasks, total: b.total, on_duty: onDuty.get(w.id) ?? 0, posts: posts.get(w.id) ?? 0 }
    }),
    people,
    departments: [...store.departments.values()]
      .filter((d) => d.enabled && (perDepartment.get(d.id) ?? 0) > 0)
      .sort((a, b) => a.code.localeCompare(b.code))
      .map((d) => ({ id: d.id, code: d.code, name: d.name, on_ground: perDepartment.get(d.id) ?? 0 })),
    department_id: picked,
    department_name: picked ? (store.departments.get(picked)?.name ?? null) : null,
    by_work_point: [...counts.entries()]
      .map(([work_point_id, count]) => ({ work_point_id, display_name: store.workPoints.get(work_point_id)?.display_name ?? work_point_id, count }))
      .sort((a, b) => b.count - a.count || a.display_name.localeCompare(b.display_name, 'ro', { numeric: true })),
    central_posts: posts.get(CENTRAL_ID) ?? 0,
  }
}
