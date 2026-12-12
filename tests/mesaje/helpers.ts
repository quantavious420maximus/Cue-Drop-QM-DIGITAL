import { ALL_SCOPE, scopeOf, type Scope } from '../../src/domain/control/scope'
import type { Store } from '../../src/domain/store'
import { controlStore } from '../control/helpers'

export const NOW = new Date('2026-11-26T12:00:00Z')
export { ALL_SCOPE }

export const freshStore = (): Store => controlStore()

/** The first post of a department at a level, by id: the same one every time. */
export function postOf(store: Store, dep: string, level: 'sef_departament' | 'sef_echipa' | 'executie' = 'sef_departament', place?: string) {
  const p = [...store.posts.values()].filter((x) => x.department_id === `dep-${dep}` && x.level === level && (!place || x.work_point_id === place)).sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))[0]
  if (!p) throw new Error(`no post in dep-${dep}`)
  return p
}

export const scopeFor = (store: Store, postId: string): Scope => scopeOf(store, postId)!
