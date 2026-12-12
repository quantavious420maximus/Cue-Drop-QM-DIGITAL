import { levelIndex, type Editor, type NodeRef, type StructureStore } from './model'
import { validate, type StructureIssue } from './validate'

/** The whole structure in the smallest shape a screen can draw it from: tuples, not records. About a hundred kilobytes for the 959 posts. */
export interface BuilderData {
  directions: { id: string; nr: number; name: string; director: string | null }[]
  departments: { id: string; direction_id: string; code: string; name: string; enabled: boolean; head: string | null }[]
  subdepartments: { id: string; department_id: string; name: string; units: number; deployment: string }[]
  /** id, title, level index, boss id, department id, sub-department id, holder, place name. */
  posts: [string, string, number, string | null, string | null, string | null, string, string][]
  scenes: { id: string; name: string; posts: number }[]
}

/** What an editor sees: everything, or only the department of a department head. */
export function builderData(s: StructureStore, ed: Editor): BuilderData {
  const only = ed.scope === 'all' ? null : ed.scope.department_id
  const departments = [...s.departments.values()].filter((d) => only === null || d.id === only).sort((a, b) => a.code.localeCompare(b.code))
  const depIds = new Set(departments.map((d) => d.id))
  const directionIds = new Set(departments.map((d) => d.direction_id))
  const directors = new Map<string, string>()
  const heads = new Map<string, string>()
  for (const p of s.posts.values()) {
    if (p.level === 'director_directie') directors.set(p.direction_id, `${p.title}, ${p.holder}`)
    if (p.department_id && levelIndex(p.level) <= levelIndex('sef_departament') && (p.level === 'sef_departament' || !heads.has(p.department_id))) heads.set(p.department_id, `${p.title}, ${p.holder}`)
  }
  const place = (id: string): string => s.workPoints.get(id)?.display_name ?? id
  const count = new Map<string, number>()
  for (const p of s.posts.values()) count.set(p.work_point_id, (count.get(p.work_point_id) ?? 0) + 1)
  return {
    directions: [...s.directions.values()].filter((d) => only === null || directionIds.has(d.id)).sort((a, b) => a.nr - b.nr).map((d) => ({ id: d.id, nr: d.nr, name: d.name, director: directors.get(d.id) ?? null })),
    departments: departments.map((d) => ({ id: d.id, direction_id: d.direction_id, code: d.code, name: d.name, enabled: d.enabled, head: heads.get(d.id) ?? null })),
    subdepartments: [...s.subdepartments.values()].filter((x) => depIds.has(x.department_id)).map((x) => ({ id: x.id, department_id: x.department_id, name: x.name, units: x.units, deployment: x.deployment })),
    posts: [...s.posts.values()]
      .filter((p) => p.department_id !== null && depIds.has(p.department_id) && p.subdepartment_id !== null)
      .map((p): BuilderData['posts'][number] => [p.id, p.title, levelIndex(p.level), p.boss_id, p.department_id, p.subdepartment_id, p.holder, place(p.work_point_id)]),
    scenes: ed.scope === 'all' ? [...s.workPoints.values()].filter((w) => w.kind === 'scena').sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true })).map((w) => ({ id: w.id, name: w.display_name, posts: count.get(w.id) ?? 0 })) : [],
  }
}

/** The problems of the structure, for the panel: errors first, at most `max` of each. What a department head sees is only about his own department. */
export function issuesFor(s: StructureStore, ed: Editor, max = 25): { errors: StructureIssue[]; warnings: StructureIssue[]; more: number } {
  const all = validate(s)
  const mine = ed.scope === 'all' ? all : all.filter((i) => inDepartment(s, i.node, ed.scope === 'all' ? '' : ed.scope.department_id))
  const errors = mine.filter((i) => i.severity === 'error')
  const warnings = mine.filter((i) => i.severity === 'warning')
  return { errors: errors.slice(0, max), warnings: warnings.slice(0, max), more: Math.max(0, errors.length - max) + Math.max(0, warnings.length - max) }
}

function inDepartment(s: StructureStore, n: NodeRef | undefined, departmentId: string): boolean {
  if (!n) return false
  if (n.kind === 'department') return n.id === departmentId
  if (n.kind === 'subdepartment') return s.subdepartments.get(n.id)?.department_id === departmentId
  if (n.kind === 'post') return s.posts.get(n.id)?.department_id === departmentId
  return false
}
