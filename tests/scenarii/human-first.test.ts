import { describe, expect, it } from 'vitest'
import { getReport, listReports, reportFromArtist } from '../../src/domain/incident/report'
import { finishTeamTask, listTeamTasks, takeTeamTask } from '../../src/domain/incident/team'
import { advanceScenarios, currentRun, nextStep, startScenario } from '../../src/domain/scenarii/engine'
import { fullStore } from '../integration/helpers'
import { at, countOf, T0 } from './helpers'

const HEADLINER = 'trupa-nisipul-canta'

describe('ce face un om într-un panou nu se repetă', () => {
  it('artistul apasă „Nu mai pot ajunge” înainte de primul pas: anunțul lui rămâne, scenariul nu-l înlocuiește', async () => {
    const s = fullStore()
    expect(startScenario(s, 'artistul-nu-mai-poate-ajunge', 'manual', T0).ok).toBe(true)
    const human = reportFromArtist(s, { act: HEADLINER, kind: 'anulare', reason: 'sanatate', note: 'Scris de om.' }, at(1))
    if (!human.ok) throw new Error('r')
    expect(await nextStep(s, at(2))).toMatchObject({ ok: true, value: { done_steps: 1 } })
    expect(listReports(s)).toHaveLength(1)
    expect(getReport(s, human.value.id)).toMatchObject({ reason: 'sanatate', note: 'Scris de om.', status: 'nou' })
    expect(countOf(s, 'artist.reported')).toBe(1)
    expect(countOf(s, 'artist.report_replaced')).toBe(0)
  })

  it('la fel pentru întârziere, și scenariul merge mai departe cu anunțul omului', async () => {
    const s = fullStore()
    startScenario(s, 'artistul-intarzie', 'manual', T0)
    const human = reportFromArtist(s, { act: HEADLINER, kind: 'intarziere', minutes: 45 }, at(1))
    if (!human.ok) throw new Error('r')
    await nextStep(s, at(2)) // pasul 1 nu mai trimite nimic
    await nextStep(s, at(3)) // organizatorul hotărăște peste anunțul omului
    expect(countOf(s, 'artist.reported')).toBe(1)
    expect(getReport(s, human.value.id)).toMatchObject({ minutes: 45, status: 'in_lucru', decision: { by: 'organizator:regie' } })
  })

  it('fără om, pasul trimite anunțul ca înainte', async () => {
    const s = fullStore()
    startScenario(s, 'artistul-intarzie', 'automat', T0)
    await advanceScenarios(s, at(0))
    expect(countOf(s, 'artist.reported')).toBe(1)
    expect(listReports(s)[0]).toMatchObject({ minutes: 120 })
  })

  it('sarcinile preluate sau terminate de un om în panoul echipei nu se mai fac a doua oară', async () => {
    const s = fullStore()
    startScenario(s, 'artistul-nu-mai-poate-ajunge', 'automat', T0)
    for (let t = 0; t <= 20; t++) await advanceScenarios(s, at(t)) // până la hotărâre
    const [report] = listReports(s)
    const transport = listTeamTasks(s, { team: 'transport', report_id: report.id })
    expect(transport.length).toBeGreaterThan(0)
    for (const t of transport) {
      takeTeamTask(s, t.id, 'echipa:om', at(21))
      finishTeamTask(s, t.id, 'echipa:om', at(22))
    }
    const before = s.journal.all().filter((e) => e.type === 'team.task_status' && e.data.team === 'transport').length
    for (let t = 23; t <= 100; t++) await advanceScenarios(s, at(t))
    expect(currentRun(s)?.status).toBe('terminat')
    const after = s.journal.all().filter((e) => e.type === 'team.task_status' && e.data.team === 'transport')
    expect(after.length).toBe(before)
    expect(after.every((e) => e.actor === 'echipa:om')).toBe(true)
    expect(listTeamTasks(s, { team: 'transport', report_id: report.id }).every((t) => t.taken_by === 'echipa:om')).toBe(true)
    expect(getReport(s, report.id)?.status).toBe('rezolvat')
  })
})
