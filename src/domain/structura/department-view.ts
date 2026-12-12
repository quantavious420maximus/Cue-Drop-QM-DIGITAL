import { listTasks } from '../logistica/program'
import type { Task } from '../logistica/types'
import type { Store } from '../store'
import { decisionsOf } from './decisions'
import { onDuty } from './duty'
import type { Decision, Department, Direction, Post, Result, SubDepartment, WorkPoint } from './types'

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

export interface PostRow {
  post: Post
  work_point: WorkPoint
}

export interface SubDepartmentRow {
  sub: SubDepartment
  /** The team lead's post. */
  lead: PostRow | null
  posts: PostRow[]
}

export interface DepartmentView {
  department: Department
  direction: Direction | null
  /** The head of the department. */
  head: PostRow | null
  subdepartments: SubDepartmentRow[]
  /** Every post of the department, the head first, then team by team. */
  posts: PostRow[]
  /** The posts on duty now, the command building's included. */
  on_duty: PostRow[]
  /** Open tasks whose owner is this department. */
  tasks: Task[]
  /** The newest decisions a post of the department proposed or took. */
  decisions: Decision[]
}

/** The work point of a post, with a stand-in when the data lost it. */
const rowOf = (store: Store, post: Post): PostRow => ({ post, work_point: store.workPoints.get(post.work_point_id) ?? { id: post.work_point_id, kind: 'central', name: post.work_point_id, display_name: post.work_point_id, x: 0, z: 0 } })

/** The page of one department. A department that is switched off has none. */
export function departmentView(store: Store, id: string, now: Date): Result<DepartmentView> {
  const department = store.departments.get(id)
  if (!department) return fail('DEPARTMENT_NOT_FOUND', `Departamentul ${id} nu există.`)
  if (!department.enabled) return fail('DEPARTMENT_DISABLED', `Departamentul „${department.name}” este oprit. Îl poți porni din pagina structurii.`)
  const own = [...store.posts.values()].filter((p) => p.department_id === id)
  const rows = own.map((p) => rowOf(store, p))
  const subs = [...store.subdepartments.values()].filter((s) => s.department_id === id)
  const dutyIds = new Set(onDuty(store, now).filter((p) => p.department_id === id).map((p) => p.id))
  return {
    ok: true,
    value: {
      department,
      direction: store.directions.get(department.direction_id) ?? null,
      head: rows.find((r) => r.post.level === 'sef_departament' || r.post.level === 'directie_generala') ?? null,
      subdepartments: subs.map((sub) => {
        const posts = rows.filter((r) => r.post.subdepartment_id === sub.id)
        return { sub, lead: posts.find((r) => r.post.level === 'sef_echipa') ?? null, posts }
      }),
      posts: rows,
      on_duty: rows.filter((r) => dutyIds.has(r.post.id)),
      tasks: listTasks(store).filter((t) => t.status === 'de_facut' && t.owner === department.name),
      decisions: decisionsOf(store, { department_id: id, limit: 10 }),
    },
  }
}
