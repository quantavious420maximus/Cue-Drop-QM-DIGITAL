import { dataSourceOf } from '../ingest/config'
import { evacuationAt } from '../siguranta/state'
import type { Store } from '../store'
import { onDuty } from '../structura/duty'
import { reportIssueKind, reportReadings } from '../teren/report-readings'
import { fileReport } from '../teren/reports'
import { controlClock, controlState, writeControl } from './state'
import { scenarios } from './drill-scenarios'

export function simulateIncident(store: Store, kind: unknown, now: Date) {
  const scenario = scenarios.find((entry) => entry.kind === kind)
  if (!scenario || dataSourceOf(store) !== 'simulator' || evacuationAt(store, now)) return 'blocked'
  const { place_id, severity, note } = scenario
  if (reportReadings(store, now).some((r) => r.kind === reportIssueKind(scenario.kind) && r.work_point_id === place_id)) return 'active'
  const reporter = onDuty(store, controlClock(store, now)).find((p) => p.work_point_id === place_id && p.level === 'executie')
    ?? [...store.posts.values()].find((p) => p.work_point_id === place_id && p.level === 'executie')
  if (!reporter) return 'blocked'
  const result = fileReport(store, reporter.id, { kind: scenario.kind, place_id, severity, note }, now)
  if (!result.ok) return 'blocked'
  if (scenario.kind === 'coada') {
    const state = controlState(store)
    const waves = (state.gate_waves ?? []).filter((w) => now.getTime() - Date.parse(w.at) < 86400000)
    const { id, at } = result.value.report
    writeControl(store, { ...state, gate_waves: [...waves, { id, at, gate: place_id }] })
  }
  return 'added'
}
