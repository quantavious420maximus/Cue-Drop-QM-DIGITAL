import { simRunOf } from '../control/state'
import type { Store } from '../store'
import { successorOf } from './decisions'
import type { Decision } from './types'

interface PostRef {
  id: string
  title: string
  holder: string
}

/** A decision with the words the page needs: who and where by name, and which decision replaced it. */
export interface DecisionRow {
  decision: Decision
  where: string
  proposed_by: PostRef | null
  decided_by: PostRef | null
  informed: PostRef[]
  superseded_by_id: string | null
  /** The decision it replaces, when it replaces one. */
  supersedes: Decision | null
  /** Taken inside a simulation run: one that is still on, or one that has ended (the decision stayed because its effect outlived the run). Null for any other decision. */
  sim: 'on' | 'ended' | null
}

const ref = (store: Store, id: string | null): PostRef | null => {
  const p = id ? store.posts.get(id) : undefined
  return p ? { id: p.id, title: p.title, holder: p.holder } : null
}

export function decisionRow(store: Store, decision: Decision): DecisionRow {
  return {
    decision,
    where: store.workPoints.get(decision.where_work_point_id)?.display_name ?? decision.where_work_point_id,
    proposed_by: ref(store, decision.proposed_by_post_id),
    decided_by: ref(store, decision.decided_by_post_id),
    informed: decision.informed_post_ids.map((id) => ref(store, id)).filter((p): p is PostRef => p !== null),
    superseded_by_id: successorOf(store, decision.id)?.id ?? null,
    supersedes: decision.supersedes_id ? (store.decisions.get(decision.supersedes_id) ?? null) : null,
    sim: decision.sim_run === undefined ? null : decision.sim_run === simRunOf(store) ? 'on' : 'ended',
  }
}
