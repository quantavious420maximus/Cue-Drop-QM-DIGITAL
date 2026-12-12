import type { JournalEvent } from '../../types'
import type { Store } from '../../store'
import { MAX_HISTORY, type Op } from './model'
import type { Patch } from './patch'

export const EDIT = 'structura.edit'
export const UNDO = 'structura.undo'
export const REDO = 'structura.redo'
/** A draft became the active structure, or the demo went back: the edits before that no longer follow from what is on screen. */
export const APPLIED = 'structura.draft_applied'
export const REVERTED = 'structura.draft_reverted'

export interface EditEntry {
  seq: number
  at: string
  by: string
  by_label: string
  label: string
  op: Op
  patch: Patch
}

export interface LogLine {
  seq: number
  at: string
  by: string
  by_label: string
  kind: 'edit' | 'undo' | 'redo' | 'apply' | 'revert'
  label: string
}

const str = (v: unknown): string => (typeof v === 'string' ? v : '')

/**
 * The edit history of a structure, read from the journal. An edit is pushed on `applied` (and clears what could be redone); an undo takes the top of `applied` to
 * `undone`; a redo takes it back. Only the last `MAX_HISTORY` applied edits can still be undone: older ones stay in the log, which is never shortened.
 */
export function historyOf(store: Pick<Store, 'journal'>): { applied: EditEntry[]; undone: EditEntry[]; log: LogLine[] } {
  const applied: EditEntry[] = []
  let undone: EditEntry[] = []
  const log: LogLine[] = []
  for (const e of store.journal.all()) {
    if (e.type !== EDIT && e.type !== UNDO && e.type !== REDO && e.type !== APPLIED && e.type !== REVERTED) continue
    const common = { seq: e.seq, at: e.at, by: e.actor ?? '', by_label: str(e.data.by_label) }
    if (e.type === APPLIED || e.type === REVERTED) {
      // a barrier: what could be undone or redone before it belongs to a structure that is no longer the active one
      applied.length = 0
      undone = []
      log.push({ ...common, kind: e.type === APPLIED ? 'apply' : 'revert', label: str(e.data.label) })
    } else if (e.type === EDIT) {
      applied.push({ ...common, label: str(e.data.label), op: e.data.op as Op, patch: (e.data.patch as Patch | undefined) ?? [] })
      if (applied.length > MAX_HISTORY) applied.shift()
      undone = []
      log.push({ ...common, kind: 'edit', label: str(e.data.label) })
    } else if (e.type === UNDO) {
      const top = applied.pop()
      if (top) undone.push(top)
      log.push({ ...common, kind: 'undo', label: str(e.data.label) })
    } else {
      const top = undone.pop()
      if (top) applied.push(top)
      log.push({ ...common, kind: 'redo', label: str(e.data.label) })
    }
  }
  return { applied, undone, log }
}

export type { JournalEvent }
