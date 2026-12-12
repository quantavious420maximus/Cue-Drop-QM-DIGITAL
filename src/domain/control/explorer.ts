import type { Store } from '../store'
import { onDuty } from '../structura/duty'
import { chainOf } from '../structura/post-view'
import { SHIFT_LABEL, type Post } from '../structura/types'
import { controlClock } from './state'
import { isAll, isNodeKind, scopeAllows, type NodeKind, type Scope } from './scope'
import { placesOf, resolveLevel } from './zone-level'

export interface OrgPerson {
  post_id: string
  title: string
  holder: string
  substitute: string | null
  employer: string
  level: Post['level']
  work_point_id: string
  work_point: string
  department: string
  /** The sub-department (the team) the post belongs to; null for a post that is not in one. */
  subdepartment: string | null
  /** On shift now: the shift of the post contains the time the control room follows. */
  on_shift: boolean
  shift: string
}

export interface OrgChild {
  kind: NodeKind
  id: string
  title: string
  subtitle: string
  posts: number
  on_shift: number
}

export interface Crumb {
  kind: NodeKind | 'root'
  id: string
  title: string
}

export interface OrgNode {
  kind: NodeKind | 'root'
  id: string
  title: string
  subtitle: string
  /** From the top of what the session may open down to this node, this node last. */
  breadcrumb: Crumb[]
  /** The next level, which opens beneath this one. */
  children: OrgChild[]
  /** The head or the team lead of this node, with holder, substitute and employer. */
  lead: OrgPerson | null
  /** The people of this node, those on shift first. For a work point they carry their department, for the screen to group them. */
  people: OrgPerson[]
  /** For a post: the path up to the general director, nearest first, as bare lines. */
  chain: OrgPerson[]
  /** For a post: what it escalates, and to whom. */
  escalation: { situation: string; to: string; reports_when: string } | null
  on_shift: number
  posts: number
}

const byShiftThenLevel = (a: OrgPerson, b: OrgPerson): number => Number(b.on_shift) - Number(a.on_shift) || LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level] || a.post_id.localeCompare(b.post_id, 'en', { numeric: true })
const LEVEL_ORDER: Record<Post['level'], number> = { directie_generala: 0, director_directie: 1, sef_departament: 2, sef_echipa: 3, executie: 4 }

/** What the explorer needs of one post. Reads the shift against the clock the control room follows. */
export function personOf(store: Store, post: Post, shiftNow: ReadonlySet<string>): OrgPerson {
  return {
    post_id: post.id,
    title: post.title,
    holder: post.holder,
    substitute: post.substitute,
    employer: post.employer,
    level: post.level,
    work_point_id: post.work_point_id,
    work_point: store.workPoints.get(post.work_point_id)?.display_name ?? post.work_point_id,
    department: store.departments.get(post.department_id ?? '')?.name ?? store.directions.get(post.direction_id)?.name ?? '',
    subdepartment: post.subdepartment_id ? (store.subdepartments.get(post.subdepartment_id)?.name ?? null) : null,
    on_shift: shiftNow.has(post.id),
    shift: SHIFT_LABEL[post.shift],
  }
}

const sorted = (posts: Post[], store: Store, shift: ReadonlySet<string>, visible: (p: Post) => boolean): OrgPerson[] => posts.filter(visible).map((p) => personOf(store, p, shift)).sort(byShiftThenLevel)

const countOf = (posts: Post[], shift: ReadonlySet<string>) => ({ posts: posts.length, on_shift: posts.filter((p) => shift.has(p.id)).length })

/** The node the explorer opens first for a scope: the root for everybody, the direction of a director, the department of a head, the team of a lead, the place of a post. */
export function rootOf(store: Store, scope: Scope): { kind: NodeKind | 'root'; id: string } {
  if (isAll(scope)) return { kind: 'root', id: '' }
  const post = store.posts.get(scope.post_id ?? '')
  if (!post) return { kind: 'root', id: '' }
  switch (scope.kind) {
    case 'direction':
      return { kind: 'direction', id: post.direction_id }
    case 'department':
      return { kind: 'department', id: post.department_id ?? '' }
    case 'team':
      return { kind: 'subdepartment', id: post.subdepartment_id ?? '' }
    default:
      return { kind: 'workpoint', id: post.work_point_id }
  }
}

/**
 * The data of one level of the organisation, for the `OrgExplorer`: direction, department, sub-department, team lead, members, with
 * who is on shift now first, the breadcrumb back up, and for a post the path up to the general director. Every node is checked against
 * the scope: what a session may not open is not in the answer (a child it cannot open is not listed, a person outside it is not named).
 * Returns null for an unknown id and for a node the scope may not open.
 */
export function orgNode(store: Store, kind: string, id: string, now: Date, scope: Scope, zoneParam: string | null = null): OrgNode | null {
  // an open zone narrows the counts and the people to the posts at its places; an unknown or forbidden zone narrows nothing
  const zone = resolveLevel(store, scope, { zona: zoneParam }).zone
  const here = zone ? new Set(placesOf(store, zone)) : null
  const zoned = (posts: Post[]): Post[] => (here ? posts.filter((p) => here.has(p.work_point_id)) : posts)
  const keep = (posts: Post[]): boolean => !here || zoned(posts).length > 0
  const shift = new Set(onDuty(store, controlClock(store, now)).map((p) => p.id))
  const all = [...store.posts.values()]
  const inScope = (p: Post): boolean => isAll(scope) || scope.post_ids.has(p.id)
  const open = (k: NodeKind, i: string): boolean => scopeAllows(scope, k, i)
  const base = (over: Pick<OrgNode, 'kind' | 'id' | 'title' | 'subtitle'> & Partial<OrgNode>): OrgNode => ({ breadcrumb: [], children: [], lead: null, people: [], chain: [], escalation: null, on_shift: 0, posts: 0, ...over })
  const trail = (crumbs: Crumb[]): Crumb[] => crumbs.filter((c) => c.kind === 'root' ? isAll(scope) : open(c.kind, c.id))

  if (kind === 'root') {
    if (!isAll(scope)) return null
    const children = [...store.directions.values()].sort((a, b) => a.nr - b.nr).map((d): OrgChild => {
      const posts = all.filter((p) => p.direction_id === d.id)
      return { kind: 'direction', id: d.id, title: d.name, subtitle: d.head_title, ...countOf(posts, shift) }
    })
    return base({ kind: 'root', id: '', title: 'Organizația', subtitle: `${children.length} direcții`, breadcrumb: [{ kind: 'root', id: '', title: 'Organizația' }], children, ...countOf(all, shift) })
  }
  if (!isNodeKind(kind) || !open(kind, id)) return null
  const root: Crumb = { kind: 'root', id: '', title: 'Organizația' }

  switch (kind) {
    case 'direction': {
      const d = store.directions.get(id)
      if (!d) return null
      const posts = all.filter((p) => p.direction_id === id)
      const head = posts.find((p) => p.level === 'director_directie')
      const children = [...store.departments.values()].filter((x) => x.direction_id === id && x.enabled && open('department', x.id) && keep(all.filter((p) => p.department_id === x.id))).sort((a, b) => a.code.localeCompare(b.code)).map((x): OrgChild => ({ kind: 'department', id: x.id, title: `${x.code} · ${x.name}`, subtitle: x.head_title, ...countOf(zoned(all.filter((p) => p.department_id === x.id)), shift) }))
      return base({ kind, id, title: d.name, subtitle: d.mandate, breadcrumb: trail([root, { kind, id, title: d.name }]), children, lead: head ? personOf(store, head, shift) : null, ...countOf(zoned(posts), shift) })
    }
    case 'department': {
      const d = store.departments.get(id)
      if (!d) return null
      const posts = all.filter((p) => p.department_id === id)
      const head = posts.find((p) => p.level === 'sef_departament')
      const dir = store.directions.get(d.direction_id)
      const children = [...store.subdepartments.values()].filter((s) => s.department_id === id && open('subdepartment', s.id) && keep(all.filter((p) => p.subdepartment_id === s.id))).sort((a, b) => a.id.localeCompare(b.id)).map((s): OrgChild => ({ kind: 'subdepartment', id: s.id, title: s.name, subtitle: s.lead_title, ...countOf(zoned(all.filter((p) => p.subdepartment_id === s.id)), shift) }))
      return base({ kind, id, title: `${d.code} · ${d.name}`, subtitle: d.head_title, breadcrumb: trail([root, ...(dir ? [{ kind: 'direction' as const, id: dir.id, title: dir.name }] : []), { kind, id, title: d.name }]), children, lead: head ? personOf(store, head, shift) : null, ...countOf(zoned(posts), shift) })
    }
    case 'subdepartment': {
      const s = store.subdepartments.get(id)
      if (!s) return null
      const dep = store.departments.get(s.department_id)
      const dir = dep ? store.directions.get(dep.direction_id) : undefined
      const posts = all.filter((p) => p.subdepartment_id === id)
      const leads = posts.filter((p) => p.level === 'sef_echipa').sort(byId)
      const crumbs = trail([root, ...(dir ? [{ kind: 'direction' as const, id: dir.id, title: dir.name }] : []), ...(dep ? [{ kind: 'department' as const, id: dep.id, title: dep.name }] : []), { kind, id, title: s.name }])
      const single = leads.length === 1
      const children = single ? [] : leads.filter((l) => inScope(l) && keep([l, ...all.filter((p) => p.boss_id === l.id)])).map((l): OrgChild => ({ kind: 'team', id: l.id, title: `${l.title}, ${store.workPoints.get(l.work_point_id)?.display_name ?? l.work_point_id}`, subtitle: l.holder, ...countOf(zoned([l, ...all.filter((p) => p.boss_id === l.id)]), shift) }))
      return base({ kind, id, title: s.name, subtitle: s.lead_title, breadcrumb: crumbs, children, lead: single && inScope(leads[0]) && keep([leads[0]]) ? personOf(store, leads[0], shift) : null, people: sorted(zoned(posts.filter((p) => !(single && p.id === leads[0].id))), store, shift, inScope), ...countOf(zoned(posts), shift) })
    }
    case 'team': {
      const lead = store.posts.get(id)
      if (!lead) return null
      const members = all.filter((p) => p.boss_id === id)
      const s = store.subdepartments.get(lead.subdepartment_id ?? '')
      const dep = store.departments.get(lead.department_id ?? '')
      const dir = store.directions.get(lead.direction_id)
      const crumbs = trail([root, ...(dir ? [{ kind: 'direction' as const, id: dir.id, title: dir.name }] : []), ...(dep ? [{ kind: 'department' as const, id: dep.id, title: dep.name }] : []), ...(s ? [{ kind: 'subdepartment' as const, id: s.id, title: s.name }] : []), { kind, id, title: lead.title }])
      return base({ kind, id, title: lead.title, subtitle: store.workPoints.get(lead.work_point_id)?.display_name ?? lead.work_point_id, breadcrumb: crumbs, lead: personOf(store, lead, shift), people: sorted(zoned(members), store, shift, inScope), ...countOf(zoned([lead, ...members]), shift) })
    }
    case 'workpoint': {
      const w = store.workPoints.get(id)
      if (!w) return null
      const posts = all.filter((p) => p.work_point_id === id && store.departments.get(p.department_id ?? '')?.enabled !== false)
      const visible = sorted(posts, store, shift, inScope).sort((a, b) => a.department.localeCompare(b.department, 'ro') || byShiftThenLevel(a, b))
      return base({ kind, id, title: w.display_name, subtitle: 'Punct de lucru', breadcrumb: trail([...(isAll(scope) ? [root] : []), { kind, id, title: w.display_name }]), people: visible, ...countOf(posts.filter(inScope), shift) })
    }
    case 'post': {
      const p = store.posts.get(id)
      if (!p) return null
      const above = chainOf(store, p)
      const reports = all.filter((x) => x.boss_id === id)
      const dep = store.departments.get(p.department_id ?? '')
      const s = store.subdepartments.get(p.subdepartment_id ?? '')
      const crumbs = trail([root, ...(dep ? [{ kind: 'department' as const, id: dep.id, title: dep.name }] : []), ...(s ? [{ kind: 'subdepartment' as const, id: s.id, title: s.name }] : []), { kind, id, title: p.title }])
      return base({
        kind,
        id,
        title: p.title,
        subtitle: p.responsibility,
        breadcrumb: crumbs,
        lead: personOf(store, p, shift),
        people: sorted(reports, store, shift, inScope),
        chain: above.map((x) => personOf(store, x, shift)),
        escalation: { situation: p.escalate_situation, to: p.escalate_to, reports_when: p.reports_when },
        ...countOf([p, ...reports], shift),
      })
    }
  }
}

const byId = (a: Post, b: Post): number => a.id.localeCompare(b.id, 'en', { numeric: true })
