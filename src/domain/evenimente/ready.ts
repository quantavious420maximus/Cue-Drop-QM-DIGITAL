import { toCsv, type Cell } from '../bani/csv'
import { holderOf, statusOf } from '../oameni/people'
import { headOf } from '../structura/builder/model'
import { oameniState } from '../oameni/state'
import type { Store } from '../store'

/** Who has not entered yet, and why: no post, a post but no invitation (or one that ran out), or an invitation nobody opened. */
export const WAITING_STATES = ['fara_post', 'pe_post', 'invitat'] as const
export type WaitingState = (typeof WAITING_STATES)[number]

export interface EmptyPost {
  post_id: string
  title: string
  department_id: string | null
  department: string | null
}

export interface Waiting {
  person_id: string
  name: string
  state: WaitingState
  post_id: string | null
  post: string | null
  department: string | null
}

export interface HeadlessDepartment {
  department_id: string
  code: string
  name: string
  /** The post of the head, when the structure has one (it is empty); null when the department has no post of a head at all. */
  head_post_id: string | null
}

export interface DepartmentFill {
  department_id: string
  code: string
  name: string
  empty: number
  total: number
}

/** „Gata de lucru”: what is still missing before the event can start working. Every number comes from the people and the structure of the event itself. */
export interface Readiness {
  posts_total: number
  posts_empty: number
  people_total: number
  people_active: number
  /** Departments with at least one empty post, the emptiest first. */
  by_department: DepartmentFill[]
  /** The first `cap` empty posts in the order of the document; `posts_empty` is the full number. */
  empty_posts: EmptyPost[]
  not_entered: Waiting[]
  departments_without_head: HeadlessDepartment[]
  /**
   * „Gata de lucru”: there are people, every department has a head who holds the post, and nobody is still waiting to enter. Empty posts may remain
   * (the smallest template has 225): they are listed, not a block.
   */
  ready: boolean
  /** Ready and not one post left empty. */
  complete: boolean
}

/** The list the page shows; the file has the whole of it. */
export const EMPTY_CAP = 200

/** Reads only. Works on the view of one event (`eventStore`), and on any store. */
export function readiness(store: Store, now: Date, cap = EMPTY_CAP): Readiness {
  const state = oameniState(store)
  const dept = (id: string | null) => (id ? (store.departments.get(id)?.name ?? null) : null)
  const posts = [...store.posts.values()]
  const empty = posts.filter((p) => !holderOf(state, p.id))
  const fill = new Map<string, DepartmentFill>()
  for (const p of posts) {
    if (p.department_id === null) continue
    const d = store.departments.get(p.department_id)
    if (!d) continue
    const row = fill.get(d.id) ?? { department_id: d.id, code: d.code, name: d.name, empty: 0, total: 0 }
    row.total++
    if (!holderOf(state, p.id)) row.empty++
    fill.set(d.id, row)
  }
  const people = state.people.filter((p) => p.revoked_at === null)
  const not_entered: Waiting[] = []
  let active = 0
  for (const p of people) {
    const st = statusOf(state, p, now)
    if (st === 'activ') {
      active++
      continue
    }
    if (st === 'revocat') continue
    const post = p.post_id ? store.posts.get(p.post_id) : undefined
    not_entered.push({ person_id: p.id, name: p.name, state: st === 'fara_post' ? 'fara_post' : st === 'invitat' ? 'invitat' : 'pe_post', post_id: p.post_id, post: post?.title ?? null, department: dept(post?.department_id ?? p.department_id) })
  }
  const headless: HeadlessDepartment[] = []
  for (const d of [...store.departments.values()].filter((x) => x.enabled).sort((a, b) => a.code.localeCompare(b.code))) {
    // the head is the post of level „șef de departament”; the general direction's own department has the general director instead
    const head = headOf(store.posts, d.id)
    if (head && holderOf(state, head.id)) continue
    headless.push({ department_id: d.id, code: d.code, name: d.name, head_post_id: head?.id ?? null })
  }
  const by_department = [...fill.values()].filter((r) => r.empty > 0).sort((a, b) => b.empty - a.empty || a.code.localeCompare(b.code))
  return {
    posts_total: posts.length,
    posts_empty: empty.length,
    people_total: people.length,
    people_active: active,
    by_department,
    empty_posts: empty.slice(0, cap).map((p) => ({ post_id: p.id, title: p.title, department_id: p.department_id, department: dept(p.department_id) })),
    not_entered,
    departments_without_head: headless,
    ready: posts.length > 0 && people.length > 0 && not_entered.length === 0 && headless.length === 0,
    complete: posts.length > 0 && empty.length === 0 && people.length > 0 && not_entered.length === 0 && headless.length === 0,
  }
}

export const READINESS_COLUMNS = ['Ce lipsește', 'Departament', 'Cod post', 'Post', 'Persoană', 'Stare'] as const
const WAIT_WORD: Record<WaitingState, string> = { fara_post: 'fără post', pe_post: 'pe post, fără invitație în curs', invitat: 'invitat, încă nu a intrat' }

/** The checklist as a file: one row for every empty post, every person who has not entered and every department without a head (the whole of it, not only what the page lists). */
export function readinessCsv(store: Store, now: Date): { filename: string; body: string } {
  const r = readiness(store, now, Number.MAX_SAFE_INTEGER)
  const rows: Cell[][] = [
    ...r.departments_without_head.map((d): Cell[] => ['departament fără șef', `${d.code} · ${d.name}`, d.head_post_id, d.head_post_id ? (store.posts.get(d.head_post_id)?.title ?? null) : null, null, d.head_post_id ? 'postul de șef e gol' : 'nu are post de șef']),
    ...r.not_entered.map((w): Cell[] => ['nu a intrat încă', w.department, w.post_id, w.post, w.name, WAIT_WORD[w.state]]),
    ...r.empty_posts.map((p): Cell[] => ['post gol', p.department, p.post_id, p.title, null, 'fără om pus pe el']),
  ]
  return { filename: 'scena-gata-de-lucru.csv', body: toCsv(READINESS_COLUMNS, rows) }
}

