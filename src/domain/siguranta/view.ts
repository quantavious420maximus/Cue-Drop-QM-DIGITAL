import { isAll, type Scope } from '../control/scope'
import type { Telemetry } from '../control/types'
import type { Store } from '../store'
import { mayEvacuateAs } from './access'
import { densityRows, effectiveThresholds, type DensityRow } from './density'
import { evacuationView, type EvacuationView } from './evacuation'
import { evacuationAt, sigurantaState } from './state'
import { evacuationTargets, type EvacuationTarget } from './targets'
import type { Step } from './types'

export interface SafetyView {
  /** The evacuation in force at the instant looked at, or null. */
  evacuation: EvacuationView | null
  /** The session may start and end an evacuation (and only in the present: the screen blocks the buttons while it looks at another moment). */
  can_evacuate: boolean
  /** The sectors' density; the text of each step (procedure and recommended action) is the screen's own table (`STEP_PROCEDURE`), not repeated on every poll. */
  density: Omit<DensityRow, 'procedure' | 'recommended'>[]
  thresholds: { values: Record<Step, number>; edited_by: string | null; edited_at: string | null }
  targets: EvacuationTarget[]
}

/** The safety part of the control view: the evacuation at the instant, the density of the sectors the session may see, the steps and their texts. A pure read. */
export function safetyView(store: Store, at: Date, scope: Scope, sessionPostId: string | null, t: Pick<Telemetry, 'sectors'>): SafetyView {
  const e = evacuationAt(store, at)
  const can = mayEvacuateAs(store, sessionPostId, isAll(scope) && scope.post_id === null)
  const mine = (id: string): boolean => isAll(scope) || scope.work_point_ids.has(id)
  const state = sigurantaState(store)
  return {
    evacuation: e ? evacuationView(e, at, can || isAll(scope)) : null,
    can_evacuate: can,
    density: densityRows(store, { sectors: t.sectors.filter((s) => mine(s.id)) }).map(({ procedure: _p, recommended: _r, ...row }) => row),
    thresholds: { values: effectiveThresholds(store), edited_by: state.thresholds?.edited_by ?? null, edited_at: state.thresholds?.edited_at ?? null },
    targets: can ? evacuationTargets(store) : [],
  }
}
