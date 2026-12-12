import type { Store } from '../store'
import type { Department, Direction } from './types'

export interface TreeDepartment extends Department {
  subdepartments: number
  posts: number
}

export interface TreeDirection extends Direction {
  departments: TreeDepartment[]
  posts: number
}

/** The whole structure in the order of the document: directions, their departments (switched off ones too), with the counts. Only counts, never the posts themselves. */
export function tree(store: Store): TreeDirection[] {
  const subs = new Map<string, number>()
  for (const s of store.subdepartments.values()) subs.set(s.department_id, (subs.get(s.department_id) ?? 0) + 1)
  const posts = new Map<string, number>()
  for (const p of store.posts.values()) if (p.department_id) posts.set(p.department_id, (posts.get(p.department_id) ?? 0) + 1)
  const departments = [...store.departments.values()].sort((a, b) => a.code.localeCompare(b.code))
  return [...store.directions.values()]
    .sort((a, b) => a.nr - b.nr)
    .map((d) => {
      const own = departments.filter((x) => x.direction_id === d.id).map((x) => ({ ...x, subdepartments: subs.get(x.id) ?? 0, posts: posts.get(x.id) ?? 0 }))
      return { ...d, departments: own, posts: own.reduce((n, x) => n + x.posts, 0) }
    })
}
