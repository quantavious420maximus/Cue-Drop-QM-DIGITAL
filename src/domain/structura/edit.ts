import { append } from '../journal'
import type { Store } from '../store'
import type { Department, Result, WorkPoint } from './types'

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

export const MAX_NAME = 80

const clamp = (n: number): number => Math.min(100, Math.max(0, Math.round(n * 10) / 10))

function cleanName(name: unknown): string | null {
  if (typeof name !== 'string') return null
  const t = name.trim().replace(/\s+/g, ' ')
  return t === '' || t.length > MAX_NAME ? null : t
}

const noPoint = <T>(id: string) => fail<T>('WORK_POINT_NOT_FOUND', `Punctul de lucru ${id} nu există.`)

/** Moves a work point on the ground layout. The position stays inside the square from 0 to 100. */
export function moveWorkPoint(store: Store, id: string, x: number, z: number, by: string, now: Date): Result<WorkPoint> {
  const point = store.workPoints.get(id)
  if (!point) return noPoint(id)
  if (!Number.isFinite(x) || !Number.isFinite(z)) return fail('BAD_POSITION', 'Poziția trebuie să fie două numere.')
  const next: WorkPoint = { ...point, x: clamp(x), z: clamp(z) }
  store.workPoints.set(id, next)
  append(store, { type: 'workpoint.moved', actor: by, subject: `workpoint:${id}`, data: { work_point_id: id, from_x: point.x, from_z: point.z, x: next.x, z: next.z }, synthetic: true }, now)
  return { ok: true, value: next }
}

/**
 * Gives a work point a new display name. The stage of its acts and the starting point of its transports take the new name too,
 * so they keep agreeing. The name in the document stays: the posts are tied to the id, not to the name.
 */
export function renameWorkPoint(store: Store, id: string, name: string, by: string, now: Date): Result<WorkPoint> {
  const point = store.workPoints.get(id)
  if (!point) return noPoint(id)
  const clean = cleanName(name)
  if (clean === null) return fail('BAD_NAME', `Scrie un nume de cel mult ${MAX_NAME} de caractere.`)
  if (clean === point.display_name) return { ok: true, value: point }
  const next: WorkPoint = { ...point, display_name: clean }
  store.workPoints.set(id, next)
  for (const s of [...store.slots.values()]) if (s.work_point_id === id) store.slots.set(s.id, { ...s, stage: clean })
  for (const t of [...store.transports.values()]) if (t.from === point.display_name) store.transports.set(t.id, { ...t, from: clean })
  append(store, { type: 'workpoint.renamed', actor: by, subject: `workpoint:${id}`, data: { work_point_id: id, from: point.display_name, to: clean }, synthetic: true }, now)
  return { ok: true, value: next }
}

/** Switches a department on or off. A department that is off leaves the people on duty, the map, its own page and the console menu. */
export function setDepartmentEnabled(store: Store, id: string, enabled: boolean, by: string, now: Date): Result<Department> {
  const department = store.departments.get(id)
  if (!department) return fail('DEPARTMENT_NOT_FOUND', `Departamentul ${id} nu există.`)
  if (department.enabled === enabled) return { ok: true, value: department }
  const next: Department = { ...department, enabled }
  store.departments.set(id, next)
  append(store, { type: 'department.toggled', actor: by, subject: `department:${id}`, data: { department_id: id, enabled }, synthetic: true }, now)
  return { ok: true, value: next }
}
