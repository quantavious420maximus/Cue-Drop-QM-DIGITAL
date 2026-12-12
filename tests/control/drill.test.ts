import { expect, it } from 'vitest'
import { simulateIncident } from '../../src/domain/control/drill'
import { issueSpans } from '../../src/domain/control/day'
import { ALL_SCOPE } from '../../src/domain/control/scope'
import { controlView } from '../../src/domain/control/view'
import { writeIngest } from '../../src/domain/ingest/config'
import { reportReadings } from '../../src/domain/teren/report-readings'
import { at, controlStore } from './helpers'

it('places three independent reports on the timeline and control desk without duplicate confirmations', () => {
  const store = controlStore()
  const now = at(20)
  for (const [kind, place, severity] of [['coada', 'poarta-2', 2], ['stoc', 'bar-3', 1], ['incident', 'sector-2', 3]] as const) {
    expect(simulateIncident(store, kind, now), kind).toBe('added')
    expect(simulateIncident(store, kind, now)).toBe('active')
    const match = { kind: 'raport_' + kind, work_point_id: place, severity }
    expect(issueSpans(store, now, ALL_SCOPE)).toContainEqual(expect.objectContaining(match))
    const view = controlView(store, now, ALL_SCOPE, null)
    expect(view.issues.find((i) => i.key === match.kind + ':' + place)?.actions.length).toBeGreaterThan(0)
    expect(view.timeline.some((e) => e.work_point_ids.includes(place))).toBe(true)
  }
  expect(reportReadings(store, now)).toHaveLength(3)
  expect(simulateIncident(store, 'coada', at(20, 46))).toBe('added')
})

it('rejects unknown requests and live data without writing reports', () => {
  const store = controlStore()
  expect(simulateIncident(store, 'ajutor', at(20))).toBe('blocked')
  writeIngest(store, { source: 'live' })
  expect(simulateIncident(store, 'stoc', at(20))).toBe('blocked')
  expect(reportReadings(store, at(20))).toHaveLength(0)
})
