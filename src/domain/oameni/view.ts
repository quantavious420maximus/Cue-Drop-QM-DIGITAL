import type { Store } from '../store'
import { fold, holderOf, liveInvitation, statusOf } from './people'
import { allowsPerson, allowsPost, type PeopleScope } from './scope'
import { oameniState } from './state'
import { isPersonStatus, PERSON_STATUSES, type PersonStatus } from './types'

export const PAGE_SIZE = 50

/** What the list can be narrowed to: the demo holders of the structure are not people the organiser brought in, so they have their own filter. */
export type StatusFilter = PersonStatus | 'demo'

export interface PersonRow {
  /** A stable key: the person's id, or `demo:<post id>`. */
  key: string
  kind: 'real' | 'demo'
  id: string | null
  name: string
  email: string | null
  phone: string | null
  firm: string | null
  post_id: string | null
  post_title: string | null
  work_point: string | null
  department_id: string | null
  department: string | null
  status: StatusFilter
  invitation_id: string | null
}

export interface PeopleQuery {
  q?: string
  department?: string
  status?: string
  /** Page number from 1. */
  page?: number
  /** Show the invented holders of the posts in the list too (only when the status is not one of the real ones). */
  demo?: boolean
}

export interface PeopleView {
  rows: PersonRow[]
  total: number
  page: number
  pages: number
  /** The people brought in that the scope may see, by state, before any filter. */
  counts: Record<PersonStatus, number>
  /** Posts of the scope with nobody put on them (the demo holders do not count). */
  free_posts: number
  demo_posts: number
  departments: { id: string; code: string; name: string }[]
}

/** The departments a scope may filter by, in the order of the document. */
export function departmentsFor(store: Store, scope: PeopleScope): PeopleView['departments'] {
  return [...store.departments.values()]
    .filter((d) => scope.all || scope.department_ids.has(d.id))
    .sort((a, b) => a.code.localeCompare(b.code))
    .map((d) => ({ id: d.id, code: d.code, name: d.name }))
}

/** The people page: the people brought in (by the scope's reach) and, on request, the invented holders of the posts, filtered, searched and cut into pages. Reads only. */
export function listPeople(store: Store, scope: PeopleScope, query: PeopleQuery, now: Date): PeopleView {
  const state = oameniState(store)
  const dept = (id: string | null) => (id ? store.departments.get(id) : undefined)
  const where = (postId: string | null) => {
    const post = postId ? store.posts.get(postId) : undefined
    return { title: post?.title ?? null, point: post ? (store.workPoints.get(post.work_point_id)?.display_name ?? null) : null }
  }
  const visible = state.people.filter((p) => allowsPerson(store, scope, p))
  const counts = Object.fromEntries(PERSON_STATUSES.map((s) => [s, 0])) as Record<PersonStatus, number>
  const real: PersonRow[] = visible.map((p) => {
    const status = statusOf(state, p, now)
    counts[status]++
    const w = where(p.post_id)
    return { key: p.id, kind: 'real', id: p.id, name: p.name, email: p.email, phone: p.phone, firm: p.firm, post_id: p.post_id, post_title: w.title, work_point: w.point, department_id: p.department_id, department: dept(p.department_id)?.name ?? null, status, invitation_id: liveInvitation(state, p.id)?.id ?? null }
  })
  const posts = [...store.posts.values()].filter((p) => allowsPost(store, scope, p.id))
  const free_posts = posts.filter((p) => !holderOf(state, p.id)).length
  const wantStatus = isPersonStatus(query.status) || query.status === 'demo' ? (query.status as StatusFilter) : null
  const showDemo = wantStatus === 'demo' || (query.demo === true && wantStatus === null)
  const demo: PersonRow[] = showDemo
    ? posts.map((p) => {
        const w = where(p.id)
        return { key: `demo:${p.id}`, kind: 'demo', id: null, name: p.holder, email: null, phone: null, firm: p.employer, post_id: p.id, post_title: w.title, work_point: w.point, department_id: p.department_id, department: dept(p.department_id)?.name ?? null, status: 'demo', invitation_id: null }
      })
    : []
  const text = fold(query.q ?? '')
  const wantDept = query.department && store.departments.has(query.department) ? query.department : null
  const rows = [...real, ...demo].filter((r) => {
    if (wantStatus && r.status !== wantStatus) return false
    if (wantDept && r.department_id !== wantDept) return false
    if (text === '') return true
    return [r.name, r.email ?? '', r.firm ?? '', r.post_title ?? '', r.post_id ?? '', r.work_point ?? '', r.department ?? ''].some((v) => fold(v).includes(text))
  })
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const page = Math.min(pages, Math.max(1, Math.trunc(query.page ?? 1) || 1))
  return { rows: rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), total: rows.length, page, pages, counts, free_posts, demo_posts: posts.length, departments: departmentsFor(store, scope) }
}

/** The free posts of a scope (optionally of one department), for the picker: id, title and place. At most `cap`. */
export function freePosts(store: Store, scope: PeopleScope, department: string | null, cap = 300): { id: string; title: string; point: string }[] {
  const state = oameniState(store)
  const out: { id: string; title: string; point: string }[] = []
  for (const p of store.posts.values()) {
    if (out.length >= cap) break
    if (department && p.department_id !== department) continue
    if (!allowsPost(store, scope, p.id) || holderOf(state, p.id)) continue
    out.push({ id: p.id, title: p.title, point: store.workPoints.get(p.work_point_id)?.display_name ?? '' })
  }
  return out
}
