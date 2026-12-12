import type { Store } from '../store'
import type { CreatieRun, GalleryItem, GpuDelegate, StartRequest } from './types'

/** The seam between Creație's functions and the one store: `run:<id>`, `item:<id>`, `request:<id>`, `delegate:<departmentId>`. */
export const runKey = (id: string) => `run:${id}`
export const itemKey = (id: string) => `item:${id}`
export const requestKey = (id: string) => `request:${id}`
export const delegateKey = (departmentId: string) => `delegate:${departmentId}`

export function allRuns(store: Store): CreatieRun[] {
  const out: CreatieRun[] = []
  for (const r of store.creatie.values()) if (r.kind === 'run') out.push(r.value)
  return out.sort((a, b) => b.startedAt.localeCompare(a.startedAt) || b.id.localeCompare(a.id))
}
export function getRun(store: Store, id: string): CreatieRun | null {
  const r = store.creatie.get(runKey(id))
  return r?.kind === 'run' ? r.value : null
}
export const putRun = (store: Store, run: CreatieRun): void => void store.creatie.set(runKey(run.id), { kind: 'run', value: run })

export function allItems(store: Store): GalleryItem[] {
  const out: GalleryItem[] = []
  for (const r of store.creatie.values()) if (r.kind === 'item') out.push(r.value)
  return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id))
}
export function getItem(store: Store, id: string): GalleryItem | null {
  const r = store.creatie.get(itemKey(id))
  return r?.kind === 'item' ? r.value : null
}
export const putItem = (store: Store, item: GalleryItem): void => void store.creatie.set(itemKey(item.id), { kind: 'item', value: item })
export const dropItem = (store: Store, id: string): void => void store.creatie.delete(itemKey(id))

export function allRequests(store: Store): StartRequest[] {
  const out: StartRequest[] = []
  for (const r of store.creatie.values()) if (r.kind === 'request') out.push(r.value)
  return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id))
}
export const putRequest = (store: Store, req: StartRequest): void => void store.creatie.set(requestKey(req.id), { kind: 'request', value: req })

export function delegateOf(store: Store, departmentId: string): GpuDelegate | null {
  const r = store.creatie.get(delegateKey(departmentId))
  return r?.kind === 'delegate' ? r.value : null
}
export const putDelegate = (store: Store, d: GpuDelegate): void => void store.creatie.set(delegateKey(d.departmentId), { kind: 'delegate', value: d })
export const dropDelegate = (store: Store, departmentId: string): void => void store.creatie.delete(delegateKey(departmentId))
