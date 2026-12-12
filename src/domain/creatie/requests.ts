import type { Store } from '../store'
import { allRequests, putRequest } from './store'
import type { CreatieViewer, StartRequest } from './types'
import { mayDecide } from './viewer'

/** A request to start the GPU, from someone who may not start it. One open request per person: asking again returns it. */
export function askToStart(store: Store, viewer: CreatieViewer, tool: string | null, now: Date): StartRequest | null {
  if (!viewer.canRequest) return null
  const open = allRequests(store).find((r) => r.state === 'trimisa' && r.by === viewer.author)
  if (open) return open
  const req: StartRequest = {
    id: `${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 7)}`, by: viewer.author, byLabel: viewer.label || 'Echipă',
    departmentId: viewer.departmentId, tool: tool && /^[a-z0-9-]{1,60}$/.test(tool) ? tool : null, createdAt: now.toISOString(), state: 'trimisa', doneAt: null,
  }
  putRequest(store, req)
  return req
}

/** The open requests this viewer may answer by starting the GPU. */
export const requestsFor = (store: Store, viewer: CreatieViewer): StartRequest[] =>
  allRequests(store).filter((r) => r.state === 'trimisa' && mayDecide(viewer, r.departmentId))

/** The open request of this viewer, if any (their own screen says it is waiting). */
export const myRequest = (store: Store, viewer: CreatieViewer): StartRequest | null =>
  allRequests(store).find((r) => r.state === 'trimisa' && r.by === viewer.author) ?? null

/** One GPU for everyone: once it starts, every open request is done. */
export function closeRequests(store: Store, now: Date): number {
  let n = 0
  for (const r of allRequests(store)) {
    if (r.state !== 'trimisa') continue
    putRequest(store, { ...r, state: 'pornita', doneAt: now.toISOString() })
    n++
  }
  return n
}
