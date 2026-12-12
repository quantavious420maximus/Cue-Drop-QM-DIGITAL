import { controlStore } from '../../control/helpers'
import type { Editor } from '../../../src/domain/structura/builder/model'
import type { Store } from '../../../src/domain/store'

export { controlStore }

/** A moment at 04:00 UTC: no shift A, B or the office is on, only C (23:00 to 07:00) is. */
export const NIGHT = new Date('2026-11-26T04:00:00Z')
/** 12:00 UTC: shifts A and the office are on. */
export const NOON = new Date('2026-11-26T12:00:00Z')

export const OWNER: Editor = { by: 'owner', label: 'Proprietar', scope: 'all' }
export const ORG: Editor = { by: 'organizator', label: 'Organizator', scope: 'all' }
export const headOfDepartment = (store: Store, departmentId: string): Editor => {
  const head = [...store.posts.values()].find((p) => p.department_id === departmentId && p.level === 'sef_departament')!
  return { by: `post:${head.id}`, label: `${head.title}, ${head.holder}`, scope: { department_id: departmentId } }
}
