import { issuesAt } from '../control/issues'
import { scopeIssues, type Scope } from '../control/scope'
import { controlClock } from '../control/state'
import { telemetryTrace } from '../control/telemetry'
import type { DataInfo, Issue } from '../control/types'
import { simulatedData } from '../control/view'
import { finViewOf, mayAccount } from '../financiar/access'
import { stockAt } from '../financiar/stock'
import { budgetRows, type BudgetRow } from '../financiar/views'
import { listTasks } from '../logistica/program'
import { dayOf } from '../logistica/time'
import type { Task } from '../logistica/types'
import { holderOf, statusOf } from '../oameni/people'
import { oameniState } from '../oameni/state'
import type { Store } from '../store'
import { onDuty } from '../structura/duty'
import type { Department, Level, Post, Result } from '../structura/types'
import { socialBlock, type SocialBlock } from '../bucla/social'
import { SOCIAL_DEPARTMENT_CODE } from '../studio/code'
import { headPostOf, mayOpenDepartment } from './access'
import { departmentRequests, type RequestRow } from './requests'

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

/** What a line of the people block says about the post: a person who came in, one invited, one put on the post with no invitation, the invented holder of the demo event, or nobody. */
export type PersonState = 'activ' | 'invitat' | 'pe_post' | 'titular_test' | 'gol'

export interface PersonLine {
  post_id: string
  post_title: string
  level: Level
  holder: string
  state: PersonState
  /** On shift by the programme at the clock of the control room. Null where no shifts are known (a prepared event). */
  on_shift: boolean | null
  work_point: string
}

export interface PeopleBlock {
  posts: number
  /** People put on a post of the department: `entered` + `invited` + `no_invite`. */
  on_post: number
  entered: number
  invited: number
  /** On a post, with no invitation in progress. */
  no_invite: number
  /** Posts held by the invented holder of the demo event (not people the organiser put there). */
  test_holders: number
  /** Posts with nobody on them (the invented holders of the demo event are not people the organiser put there, and do not count as empty). */
  empty: number
  /** Posts on shift by the programme. Null for a prepared event. */
  on_shift: number | null
  lines: PersonLine[]
}

export interface ProblemLine {
  key: string
  kind: Issue['kind']
  headline: string
  severity: 1 | 2 | 3
  since: string
  work_point_id: string
  place: string
}

export interface StockBlock {
  /** Bars and stands the department's posts stand at. */
  places: { id: string; name: string; level: number; low: number }[]
  /** Products at or under their threshold, the most urgent first (cut). */
  low: { place: string; name: string; qty: number; unit: string; minutes_left: number | null }[]
  low_total: number
}

export type TodoKind = 'decide' | 'in_work' | 'problems' | 'tasks' | 'stock' | 'no_head' | 'empty_posts' | 'not_entered'
export interface Todo {
  kind: TodoKind
  count: number
}

export interface DepartmentHome {
  department: Department
  direction: string | null
  /** `demo`: the active demo event; `event`: a prepared event (people and readiness only: its requests, problems, tasks, budget and stock do not exist yet). */
  mode: 'demo' | 'event'
  /** Where the figures come from: the one view of Event Control. Null for a prepared event, which has no figures. */
  data: DataInfo | null
  /** `HH:MM` of the clock the figures and the shifts follow; null for a prepared event. */
  clock: string | null
  /** The same moment, ISO (the day a request's term starts from); null for a prepared event. */
  clock_at: string | null
  head: { post_id: string; title: string; holder: string; state: PersonState } | null
  people: PeopleBlock
  /** Null for a prepared event. */
  requests: { received: RequestRow[]; sent: RequestRow[]; to_decide: number } | null
  tasks: { open: Task[]; due: number } | null
  problems: ProblemLine[] | null
  /** Only for a session that may see this department's accounts, and only when the department has a budget. */
  budget: BudgetRow | null
  /** Only when the department has bars or stands. */
  stock: StockBlock | null
  /** Only for the department „Social și creatori” in the demo event: the Loop of its clips (approvals waiting, approved clips, campaigns running, what the links brought). */
  social: SocialBlock | null
  /** What there is to do today, the most pressing first. Empty: nothing. */
  todo: Todo[]
}

const LEVEL_ORDER: Level[] = ['directie_generala', 'director_directie', 'sef_departament', 'sef_echipa', 'executie']

/** The scope of the department itself, for the one rule that says which problems are its business: a post of the department stands in the issue's chain. */
function departmentScope(store: Store, department: Department, posts: Post[]): Scope {
  return {
    kind: 'department',
    post_id: null,
    label: department.name,
    direction_ids: new Set(),
    department_ids: new Set([department.id]),
    subdepartment_ids: new Set(posts.map((p) => p.subdepartment_id).filter((x): x is string => x !== null)),
    post_ids: new Set(posts.map((p) => p.id)),
    work_point_ids: new Set(posts.map((p) => p.work_point_id).filter((id) => store.workPoints.has(id))),
  }
}

function peopleBlock(store: Store, posts: Post[], shift: ReadonlySet<string> | null, now: Date): PeopleBlock {
  const state = oameniState(store)
  const demo = store.eventId === undefined
  let entered = 0
  let invited = 0
  let no_invite = 0
  let empty = 0
  let test_holders = 0
  const lines = posts
    .map((post): PersonLine => {
      const person = holderOf(state, post.id)
      let st: PersonState
      let holder = ''
      if (person) {
        const s = statusOf(state, person, now)
        st = s === 'activ' ? 'activ' : s === 'invitat' ? 'invitat' : 'pe_post'
        holder = person.name
        if (st === 'activ') entered++
        else if (st === 'invitat') invited++
        else no_invite++
      } else if (demo && post.holder !== '') {
        st = 'titular_test'
        holder = post.holder
        test_holders++
      } else {
        st = 'gol'
        empty++
      }
      return { post_id: post.id, post_title: post.title, level: post.level, holder, state: st, on_shift: shift ? shift.has(post.id) : null, work_point: store.workPoints.get(post.work_point_id)?.display_name ?? '' }
    })
    .sort((a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level) || a.post_id.localeCompare(b.post_id, 'en', { numeric: true }))
  return { posts: posts.length, on_post: entered + invited + no_invite, entered, invited, no_invite, test_holders, empty, on_shift: shift ? posts.filter((p) => shift.has(p.id)).length : null, lines }
}

/**
 * The home of one department: what it has to do today, its people with their state, the requests it received and sent, its budget and stock where it has
 * any, and the open problems in its area. Every figure is read through the one view of Event Control (the simulation or the live source, said in `data`),
 * and cut to what this session may open. A pure read: it writes nothing, so a screen may ask for it as often as it likes.
 *
 * `store` is the store of the event drawn: the real store for the demo event, the view of a prepared event otherwise. A prepared event has people and
 * posts, nothing more: its requests, problems, tasks, budget and stock are the demo event's and are left out (null), not borrowed.
 */
export function departmentHome(store: Store, scope: Scope | null, departmentId: string, now: Date): Result<DepartmentHome> {
  const department = store.departments.get(departmentId)
  if (!department || !mayOpenDepartment(store, scope, departmentId)) return fail('DEPARTMENT_NOT_FOUND', 'Departamentul nu există.')
  if (!department.enabled) return fail('DEPARTMENT_DISABLED', `Departamentul „${department.name}” este oprit.`)
  const demo = store.eventId === undefined
  const posts = [...store.posts.values()].filter((p) => p.department_id === departmentId)
  const headPost = headPostOf(store, departmentId)
  const ctl = demo ? controlClock(store, now) : null
  const shift = ctl ? new Set(onDuty(store, ctl).filter((p) => p.department_id === departmentId).map((p) => p.id)) : null
  const people = peopleBlock(store, posts, shift, now)
  const head = headPost ? people.lines.find((l) => l.post_id === headPost.id) : undefined
  const base = { department, direction: store.directions.get(department.direction_id)?.name ?? null, head: headPost && head ? { post_id: headPost.id, title: headPost.title, holder: head.holder, state: head.state } : null, people }

  if (!demo) {
    const todo: Todo[] = []
    if (!headPost || head?.state === 'gol') todo.push({ kind: 'no_head', count: 1 })
    if (people.invited + people.no_invite > 0) todo.push({ kind: 'not_entered', count: people.invited + people.no_invite })
    if (people.empty > 0) todo.push({ kind: 'empty_posts', count: people.empty })
    return { ok: true, value: { ...base, mode: 'event', data: null, clock: null, clock_at: null, requests: null, tasks: null, problems: null, budget: null, stock: null, social: null, todo } }
  }

  const trace = telemetryTrace(store, now)
  const data = trace[trace.length - 1].data ?? simulatedData()
  const own = departmentScope(store, department, posts)
  // a live source that has sent nothing has no problem to show as a fact: what the screen would list are estimates from the programme, and the page says there is no figure
  const problems = (data.no_data ? [] : scopeIssues(store, own, issuesAt(store, now, trace)).visible).map((i): ProblemLine => ({ key: i.key, kind: i.kind, headline: i.headline, severity: i.severity, since: i.since, work_point_id: i.work_point_id, place: store.workPoints.get(i.work_point_id)?.display_name ?? i.work_point_id }))
  const requests = departmentRequests(store, scope, departmentId)
  const to_decide = requests.received.filter((r) => r.state === 'trimisa' && r.moves.length > 0).length
  const day = dayOf((ctl as Date).toISOString())
  const open_tasks = listTasks(store).filter((t) => t.status === 'de_facut' && t.owner === department.name)
  const due = open_tasks.filter((t) => dayOf(t.due_at) <= day).length

  const budget = scope && mayAccount(finViewOf(scope), departmentId) ? (budgetRows(store, { all: false, departments: new Set([departmentId]) })[0] ?? null) : null

  const stockIds = new Set(own.work_point_ids)
  const places = stockAt(store, now, stockIds)
  const lowRows = places.flatMap((p) => p.rows.filter((r) => r.low).map((r) => ({ place: p.name, name: r.name, qty: r.qty, unit: r.unit, minutes_left: r.minutes_left })))
  lowRows.sort((a, b) => (a.minutes_left ?? Number.MAX_SAFE_INTEGER) - (b.minutes_left ?? Number.MAX_SAFE_INTEGER) || a.qty - b.qty)
  const stock: StockBlock | null = places.length === 0 ? null : { places: places.map((p) => ({ id: p.work_point_id, name: p.name, level: p.level, low: p.low })), low: lowRows.slice(0, 5), low_total: lowRows.length }

  const todo: Todo[] = []
  if (to_decide > 0) todo.push({ kind: 'decide', count: to_decide })
  const accepted = requests.received.filter((r) => r.state === 'acceptata').length
  if (accepted > 0) todo.push({ kind: 'in_work', count: accepted })
  if (problems.length > 0) todo.push({ kind: 'problems', count: problems.length })
  if (due > 0) todo.push({ kind: 'tasks', count: due })
  if (stock && stock.low_total > 0) todo.push({ kind: 'stock', count: stock.low_total })
  if (!headPost || head?.state === 'gol') todo.push({ kind: 'no_head', count: 1 })
  if (people.invited + people.no_invite > 0) todo.push({ kind: 'not_entered', count: people.invited + people.no_invite })
  return {
    ok: true,
    value: { ...base, mode: 'demo', data, clock: (ctl as Date).toISOString().slice(11, 16), clock_at: (ctl as Date).toISOString(), requests: { ...requests, to_decide }, tasks: { open: open_tasks, due }, problems, budget, stock, social: department.code === SOCIAL_DEPARTMENT_CODE ? socialBlock(store) : null, todo },
  }
}
