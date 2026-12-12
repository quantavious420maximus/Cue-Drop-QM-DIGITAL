import { describe, expect, it } from 'vitest'
import { issuesAt } from '../../src/domain/control/issues'
import { anchorClock, FORECAST_NOTE, perform, setDemoClock, takeAction } from '../../src/domain/control/take'
import { controlState } from '../../src/domain/control/state'
import { writeIngest } from '../../src/domain/ingest/config'
import { startPrepared } from '../../src/domain/scenarii/engine'
import { HARD_EVENING_ID, stopHardEvening } from '../../src/domain/scenarii/seara-grea'
import type { Store } from '../../src/domain/store'
import { decisionRow } from '../../src/domain/structura/decision-view'
import type { Decision } from '../../src/domain/structura/types'
import { controlStore } from '../control/helpers'

/**
 * UX-002 (P0 validation, docs/ux-master/02-P0.md). Evidence tests for "can an action taken in the simulation write to records the Live source
 * treats as real". Characterisations that hold are plain tests. The two gaps the validation found (the hard evening's leftovers, the fixed „date simulate”)
 * are fixed since and their tests assert the fix.
 */

const T0 = new Date('2026-12-03T10:00:00Z')
const after = (s: number): Date => new Date(T0.getTime() + s * 1000)

/** The first operational issue that offers an action, and that action. */
function firstActionable(store: Store, now: Date) {
  const i = issuesAt(store, now).find((x) => x.suggested_actions.length > 0 && x.chain.decides && !x.kind.startsWith('factura') && !x.kind.startsWith('buget'))
  return i ? { issue: i, action: i.suggested_actions[0] } : null
}

describe('UX-002: simulation and live share one store', () => {
  it('an action taken on the prepared hard evening writes a decision to the same register the Live source reads', async () => {
    const s = controlStore()
    const before = s.decisions.size
    expect((await startPrepared(s, HARD_EVENING_ID, T0)).ok).toBe(true)
    const pick = firstActionable(s, after(30))
    expect(pick).not.toBeNull()
    const r = takeAction(s, pick!.issue.key, pick!.action.kind, pick!.issue.chain.decides!.id, after(30))
    expect(r.ok).toBe(true)
    expect(s.decisions.size).toBeGreaterThan(before)
  })

  // Was the DEFECT of the P0 validation (skipped then): the stop took away the control effects but left the decisions and the tasks of the actions taken
  // during the evening. Fixed: everything the run writes carries its mark (`sim_run`, `run` on journal lines) and the stop takes it out of the registers.
  it('DEFECT (fixed): stopping the hard evening leaves no decision or task of it behind', async () => {
    const s = controlStore()
    const decisions = s.decisions.size
    const tasks = s.tasks.size
    await startPrepared(s, HARD_EVENING_ID, T0)
    const pick = firstActionable(s, after(30))!
    takeAction(s, pick.issue.key, pick.action.kind, pick.issue.chain.decides!.id, after(30))
    expect(stopHardEvening(s, after(120))).toBe(true)
    expect(s.decisions.size).toBe(decisions)
    expect(s.tasks.size).toBe(tasks)
  })

  // This characterisation used to measure the defect (decisions and tasks left in the register). It now measures the fix: nothing of the run in the
  // registers, and the decision whole in the audit journal, marked with the run.
  it('characterisation: what the hard evening leaves behind after stop (the registers clean, the decision kept in the journal)', async () => {
    const s = controlStore()
    const decisions = s.decisions.size
    const tasks = s.tasks.size
    await startPrepared(s, HARD_EVENING_ID, T0)
    const pick = firstActionable(s, after(30))!
    const taken = takeAction(s, pick.issue.key, pick.action.kind, pick.issue.chain.decides!.id, after(30))
    stopHardEvening(s, after(120))
    expect(controlState(s).evening).toBeUndefined()
    expect(controlState(s).handled.filter((h) => Date.parse(h.at) >= T0.getTime())).toHaveLength(0)
    expect(s.decisions.size).toBe(decisions)
    expect(s.tasks.size).toBe(tasks)
    const kept = s.journal.all().filter((e) => e.type === 'decision.withdrawn')
    expect(kept).toHaveLength(1)
    expect(taken.ok && kept[0].data.decision_id).toBe(taken.ok ? taken.value.decision.id : '')
    expect(kept[0].run).toBe(`${HARD_EVENING_ID}:${T0.toISOString()}`)
  })

  // Was the LABELLING GAP of the P0 validation: perform() wrote a fixed „Event Control (date simulate)” whatever the source, and the record had no field for
  // it. Fixed: the words follow the source at that moment and the record keeps it (`data_source`), which the decision's page shows in both languages.
  it('a decision taken from Event Control in the simulation says „date simulate” and keeps the source on the record', async () => {
    const s = controlStore()
    await startPrepared(s, HARD_EVENING_ID, T0)
    const pick = firstActionable(s, after(30))!
    const r = takeAction(s, pick.issue.key, pick.action.kind, pick.issue.chain.decides!.id, after(30))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.value.decision.based_on).toMatch(/date simulate/)
    expect(Object.keys(r.value.decision)).not.toContain('source_env')
    expect(r.value.decision.data_source).toBe('simulator')
  })

  it('the same action with the Live source says „date live”, never „date simulate”', async () => {
    const s = controlStore()
    // the issue is read while the numbers are simulated (this in-memory store has no live events to raise one), then the source changes before the decision
    await startPrepared(s, HARD_EVENING_ID, T0)
    const pick = firstActionable(s, after(30))!
    writeIngest(s, { source: 'live' })
    const r = perform(s, pick.issue, pick.action, pick.issue.chain.decides!.id, after(30), null)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.value.decision.based_on).toMatch(/Event Control \(date live\)/)
    expect(r.value.decision.based_on).not.toMatch(/simulate/)
    expect(r.value.decision.data_source).toBe('live')
    const forecast = perform(s, pick.issue, pick.action, pick.issue.chain.decides!.id, after(40), FORECAST_NOTE)
    expect(forecast.ok && forecast.value.decision.based_on).toMatch(/Event Control \(date live\), prognoza/)
  })

  it('a record older than the source field keeps its own words and shows no source', () => {
    const s = controlStore()
    const old: Decision = { id: 'decizie-veche', what: 'Veche', where_work_point_id: 'poarta-1', proposed_by_post_id: 'D5', based_on: 'Event Control (date simulate), problema „x”, deschisă din 21:00.', options: [], decided_by_post_id: null, chosen: null, why: null, informed_post_ids: [], tasks: [], changed: '', created_at: T0.toISOString(), decided_at: null, supersedes_id: null, procedure_id: null }
    s.decisions.set(old.id, old)
    const row = decisionRow(s, s.decisions.get(old.id)!)
    expect(row.decision.based_on).toMatch(/date simulate/)
    expect(row.decision.data_source).toBeUndefined()
    expect(row.sim).toBeNull()
  })

  it('„Lucrează de aici” (anchorClock) is refused with the Live source: the past of Live stays read only', () => {
    const s = controlStore()
    writeIngest(s, { source: 'live' })
    const r = anchorClock(s, new Date(T0.getTime() - 3600_000), T0)
    expect(r.ok).toBe(false)
    expect(!r.ok && r.errors[0].code).toBe('LIVE_PAST')
  })

  it('characterisation: the demo clock (global, not per session) can still be moved while the source is Live', () => {
    const s = controlStore()
    writeIngest(s, { source: 'live' })
    const r = setDemoClock(s, { day: '2026-07-09', minute: 20 * 60 }, T0)
    expect(r.ok).toBe(true)
    expect(controlState(s).clock_offset_min).not.toBe(0)
  })
})
