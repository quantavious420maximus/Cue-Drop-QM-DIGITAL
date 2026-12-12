import { describe, expect, it } from 'vitest'
import { decideIncident } from '../../src/domain/incident/decide'
import { getReport, reportFromArtist } from '../../src/domain/incident/report'
import { MOVABLE_SLOT } from '../../src/domain/logistica/seed'
import { SCENARIOS } from '../../src/domain/scenarii/catalog'
import { advanceScenarios, currentRun, nextStep, startScenario, stopScenario } from '../../src/domain/scenarii/engine'
import { fullStore } from '../integration/helpers'
import { at, countOf, runAuto, T0 } from './helpers'

describe('scenariile: motorul', () => {
  it('sunt optsprezece: cele șapte, în ordinea propusă pentru prezentare, cele opt proceduri live, Event Control, apoi Studio, apoi Jackpot UGC, fiecare cu pași în ordine de timp', () => {
    expect(SCENARIOS.map((s) => s.id).slice(0, 7)).toEqual(['artistul-nu-mai-poate-ajunge', 'artistul-intarzie', 'lansare-cu-boti', 'un-clip-explodeaza', 'se-schimba-o-regula', 'autocarul-se-umple', 'val-de-intrebari'])
    expect(SCENARIOS).toHaveLength(19)
    expect(SCENARIOS.slice(7, 15).every((s) => s.id.startsWith('procedura-'))).toBe(true)
    expect(SCENARIOS[15].id).toBe('sectorul-din-fata-scenei-se-aglomereaza')
    expect(SCENARIOS[16].id).toBe('de-la-scanare-la-clip-aprobat')
    expect(SCENARIOS[17].id).toBe('jackpot-de-la-piesa-la-sase-clipuri-aprobate')
    expect(SCENARIOS[18].id).toBe('evacuare-partiala-a-sectorului-scenei-mari')
    for (const s of SCENARIOS) {
      expect(s.title.length).toBeGreaterThan(5)
      expect(s.summary.length).toBeGreaterThan(40)
      expect(s.steps.length).toBeGreaterThanOrEqual(5)
      expect(s.steps.map((x) => x.at_seconds)).toEqual([...s.steps.map((x) => x.at_seconds)].sort((a, b) => a - b))
      expect(s.steps[0].at_seconds).toBe(0)
    }
  })

  it('un singur scenariu pe rând; după oprire sau final poate porni altul', async () => {
    const s = fullStore()
    expect(startScenario(s, 'nu-exista', 'automat', T0)).toMatchObject({ ok: false, errors: [{ code: 'SCENARIO_NOT_FOUND' }] })
    expect(startScenario(s, 'lansare-cu-boti', 'rar' as never, T0)).toMatchObject({ ok: false, errors: [{ code: 'BAD_MODE' }] })
    expect(startScenario(s, 'lansare-cu-boti', 'manual', T0).ok).toBe(true)
    expect(startScenario(s, 'val-de-intrebari', 'automat', T0)).toMatchObject({ ok: false, errors: [{ code: 'ALREADY_RUNNING' }] })
    expect(startScenario(s, 'lansare-cu-boti', 'manual', T0).ok).toBe(false)
    expect(stopScenario(s, at(1)).ok).toBe(true)
    expect(currentRun(s)?.status).toBe('oprit')
    expect(stopScenario(s, at(2))).toMatchObject({ ok: false, errors: [{ code: 'NOT_RUNNING' }] })
    expect(startScenario(s, 'val-de-intrebari', 'manual', at(3)).ok).toBe(true)
    expect(currentRun(s)?.scenario_id).toBe('val-de-intrebari')
  })

  it('pas cu pas: un pas pe „Pasul următor”, și numai în modul manual', async () => {
    const s = fullStore()
    expect(await nextStep(s, T0)).toMatchObject({ ok: false, errors: [{ code: 'NOT_RUNNING' }] })
    startScenario(s, 'lansare-cu-boti', 'manual', T0)
    expect(await advanceScenarios(s, at(1000))).toBe(0) // ceasul nu mișcă un scenariu manual
    expect(currentRun(s)?.done_steps).toBe(0)
    const total = SCENARIOS.find((x) => x.id === 'lansare-cu-boti')?.steps.length as number
    for (let i = 1; i <= total; i++) {
      const r = await nextStep(s, at(i))
      expect(r).toMatchObject({ ok: true, value: { done_steps: i, status: i === total ? 'terminat' : 'in_curs' } })
    }
    expect(countOf(s, 'scenario.step')).toBe(total)
    expect(countOf(s, 'scenario.finished')).toBe(1)
    expect(await nextStep(s, at(99))).toMatchObject({ ok: false, errors: [{ code: 'NOT_RUNNING' }] })
  })

  it('un scenariu automat refuză „Pasul următor”', async () => {
    const s = fullStore()
    startScenario(s, 'val-de-intrebari', 'automat', T0)
    expect(await nextStep(s, T0)).toMatchObject({ ok: false, errors: [{ code: 'NOT_MANUAL' }] })
  })

  it('automat: pașii se fac când le vine timpul, nu înainte, și o interogare fără nimic scadent nu scrie nimic', async () => {
    const s = fullStore()
    startScenario(s, 'lansare-cu-boti', 'automat', T0)
    expect(await advanceScenarios(s, at(0))).toBe(1)
    expect(await advanceScenarios(s, at(3))).toBe(0)
    const before = s.journal.all().length
    expect(await advanceScenarios(s, at(4))).toBe(0)
    expect(s.journal.all().length).toBe(before)
    expect(await advanceScenarios(s, at(16))).toBe(2) // și al doilea, și al treilea val
    expect(currentRun(s)?.done_steps).toBe(3)
  })

  it('fără scenariu pornit, interogarea live nu face nimic', async () => {
    const s = fullStore()
    const before = s.journal.all().length
    expect(await advanceScenarios(s, T0)).toBe(0)
    expect(s.journal.all().length).toBe(before)
  })

  it('un pas care aruncă nu blochează scenariul: e scris în jurnal și numărat', async () => {
    const s = fullStore()
    const scenario = SCENARIOS[2]
    const original = scenario.steps[1].run
    scenario.steps[1].run = () => {
      throw new Error('defect de probă')
    }
    try {
      startScenario(s, scenario.id, 'manual', T0)
      await nextStep(s, at(1))
      const r = await nextStep(s, at(2))
      expect(r).toMatchObject({ ok: true, value: { done_steps: 2 } })
      expect(s.journal.all().some((e) => e.type === 'scenario.step' && String(e.data.label).includes('defect de probă'))).toBe(true)
    } finally {
      scenario.steps[1].run = original
    }
  })

  it('scenariile cu artistul nu pornesc după ce programul a fost schimbat sau când artistul așteaptă deja un răspuns', () => {
    const s = fullStore()
    const r = reportFromArtist(s, { act: 'trupa-nisipul-canta', kind: 'intarziere', minutes: 30 }, T0)
    if (!r.ok) throw new Error('r')
    expect(startScenario(s, 'artistul-intarzie', 'automat', T0)).toMatchObject({ ok: false, errors: [{ code: 'BLOCKED' }] })
    decideIncident(s, r.value.id, { option: 'muta:30', fan_choices: [], by: 'om' }, T0)
    expect(startScenario(s, 'artistul-nu-mai-poate-ajunge', 'automat', T0)).toMatchObject({ ok: false, errors: [{ code: 'BLOCKED' }] })
    expect(s.slots.get(MOVABLE_SLOT)?.change?.kind).toBe('mutat')
  })

  it('o hotărâre luată întâi de un om nu e suprascrisă de scenariul (a)', async () => {
    const s = fullStore()
    startScenario(s, 'artistul-nu-mai-poate-ajunge', 'automat', T0)
    await advanceScenarios(s, at(8)) // raportul și cumpărătorii
    const report = [...s.reports.values()][0]
    expect(report.status).toBe('nou')
    const human = decideIncident(s, report.id, { option: 'inlocuieste:formatia-ceasul-verde', fan_choices: ['alta_zi'], by: 'organizator:om' }, at(9))
    expect(human.ok).toBe(true)
    for (let t = 9; t <= 100; t++) await advanceScenarios(s, at(t))
    expect(currentRun(s)?.status).toBe('terminat')
    expect(getReport(s, report.id)?.decision).toMatchObject({ option: 'inlocuieste:formatia-ceasul-verde', by: 'organizator:om' })
    expect(s.slots.get(MOVABLE_SLOT)).toMatchObject({ act: 'Formația Ceasul Verde', change: { kind: 'inlocuit' } })
    expect(countOf(s, 'incident.decided')).toBe(1)
    // fanii aleg doar dintre variantele pe care omul le-a oferit
    expect(s.choices.size).toBeGreaterThan(0)
    expect([...s.choices.values()].every((c) => c.choice === 'alta_zi')).toBe(true)
    expect(getReport(s, report.id)?.status).toBe('rezolvat')
  })
})

describe('un scenariu rulat din nou după „Pornește de la zero” e la fel', () => {
  it('artistul întârzie: același rezultat de două ori pe date proaspete', async () => {
    const one = fullStore()
    const two = fullStore()
    await runAuto(one, 'artistul-intarzie')
    await runAuto(two, 'artistul-intarzie')
    expect(one.slots.get(MOVABLE_SLOT)?.starts_at).toBe(two.slots.get(MOVABLE_SLOT)?.starts_at)
    expect(one.teamTasks.size).toBe(two.teamTasks.size)
  })
})
