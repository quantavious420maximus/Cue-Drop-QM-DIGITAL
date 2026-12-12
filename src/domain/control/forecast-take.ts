import { append } from '../journal'
import type { Store } from '../store'
import { alertFor } from './predictive'
import type { Scope } from './scope'
import { FORECAST_NOTE, perform } from './take'
import { telemetryTrace } from './telemetry'
import type { Result } from './types'

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

export interface TakenForecast {
  decision_id: string
  task_ids: string[]
}

/**
 * Takes the recommendation of a forecast alert. The only write path of the forecast: it goes through the same action code as an issue's
 * action (`perform`), so the decision is proposed and decided by the same rules, and the decision says „la recomandarea prognozei”.
 * No issue record is written: a forecast alert is not an issue, and „Probleme deschise” never counts it.
 */
export function acceptForecast(store: Store, key: string, byPostId: string, now: Date, scope: Scope, sessionPostId: string | null): Result<TakenForecast> {
  const found = alertFor(store, now, scope, sessionPostId, telemetryTrace(store, now), key)
  if (!found) return fail('ALERT_NOT_FOUND', 'Alerta nu mai e valabilă: prognoza s-a schimbat sau nu e în partea ta.')
  if (!found.alert.can_accept) return fail('NOT_ENTITLED', 'Nu ești cel care hotărăște aici.')
  const done = perform(store, found.issue, found.action, byPostId, now, FORECAST_NOTE)
  if (!done.ok) return done
  const { decision, task_ids } = done.value
  const places = [...new Set([found.issue.work_point_id, found.action.target_work_point_id, ...found.action.people.map((p) => p.from_work_point_id)])]
  append(store, { type: 'control.action_taken', actor: byPostId, subject: `forecast:${key}`, data: { kind: 'forecast', action: found.action.kind, label: found.action.label, effect: found.action.effect, decision_id: decision.id, work_point_id: found.issue.work_point_id, work_point_ids: places, people: found.action.people.length, via: FORECAST_NOTE }, synthetic: true }, now)
  return { ok: true, value: { decision_id: decision.id, task_ids } }
}
