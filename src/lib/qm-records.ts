import { isWrite } from '../domain/qm/tools'
import type { Reply } from '../domain/qm/types'
import type { Store } from '../domain/store'
import { terenState } from '../domain/teren/state'

/**
 * What one turn of QM left in the store, read back from the records themselves (never from the words of the answer): the requests made to people,
 * the decisions written, whether the journal says it was the owner's direct order. The screen draws the state of an order from these ids and from
 * the live rows they point to.
 */
export interface TurnRecords {
  /** The turn used a tool that changes something (an order), whatever came of it. */
  order: boolean
  /** The journal has `qm.direct` for this turn: a complete order of the owner, carried out without „Confirmi?”. */
  direct: boolean
  /** The requests to go somewhere that this turn made, one per person. */
  request_ids: string[]
  /** The decisions this turn recorded. */
  decisions: { id: string; work_point_id: string | null }[]
}

export const NO_RECORDS: TurnRecords = { order: false, direct: false, request_ids: [], decisions: [] }

/**
 * The records of the turn that ran at `now` for `by` (the label the requests are made under). Every write of a turn carries the turn's own instant,
 * so the instant and the label find exactly its rows. Pure read.
 */
export function turnRecords(store: Store, reply: Pick<Reply, 'meta'>, now: Date, by: string): TurnRecords {
  const order = reply.meta.tools.some((tool) => tool === 'batch' || isWrite(tool))
  if (!reply.meta.outcomes.includes('acted')) return { ...NO_RECORDS, order }
  const at = now.toISOString()
  const request_ids = terenState(store).requests.filter((r) => r.created_at === at && r.by_label === by).map((r) => r.id)
  const decisions: TurnRecords['decisions'] = []
  let direct = false
  const journal = store.journal.all()
  // the newest lines are at the end: the turn's own are the ones stamped with its instant
  for (let i = journal.length - 1; i >= 0 && journal[i].at >= at; i--) {
    const e = journal[i]
    if (e.at !== at) continue
    if (e.type === 'qm.direct') direct = true
    const id = e.data.decision_id
    if ((e.type === 'control.action_taken' && e.data.via === 'QM') || e.type === 'qm.direct') {
      if (typeof id === 'string' && !decisions.some((d) => d.id === id)) decisions.push({ id, work_point_id: typeof e.data.work_point_id === 'string' ? e.data.work_point_id : null })
    }
  }
  return { order, direct, request_ids, decisions: decisions.reverse() }
}
