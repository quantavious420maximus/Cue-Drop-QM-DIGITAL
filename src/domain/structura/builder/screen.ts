import type { Store } from '../../store'
import { historyOf } from './history'
import type { Editor } from './model'
import { builderData, issuesFor, type BuilderData } from './view'
import type { StructureIssue } from './validate'

export interface BuilderScreen {
  data: BuilderData
  history: { can_undo: boolean; can_redo: boolean; log: { seq: number; at: string; by_label: string; kind: 'edit' | 'undo' | 'redo' | 'apply' | 'revert'; label: string }[] }
  issues: { errors: StructureIssue[]; warnings: StructureIssue[]; more: number }
}

/** Everything the builder page draws for an editor, from the live store. A department head sees and undoes his own part only. */
export function builderScreen(store: Store, ed: Editor): BuilderScreen {
  const h = historyOf(store)
  const mine = (by: string): boolean => ed.scope === 'all' || by === ed.by
  const top = h.applied.at(-1)
  const next = h.undone.at(-1)
  return {
    data: builderData(store, ed),
    history: {
      can_undo: !!top && mine(top.by),
      can_redo: !!next && mine(next.by),
      log: h.log
        .filter((l) => mine(l.by))
        .slice(-20)
        .reverse()
        .map((l) => ({ seq: l.seq, at: l.at, by_label: l.by_label, kind: l.kind, label: l.label })),
    },
    issues: issuesFor(store, ed),
  }
}
