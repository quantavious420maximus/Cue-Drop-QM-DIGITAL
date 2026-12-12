import { describe, expect, it } from 'vitest'
import { THRESHOLDS, issuesAt, readings } from '../../src/domain/control/issues'
import { telemetryAt } from '../../src/domain/control/telemetry'
import { onDuty } from '../../src/domain/structura/duty'
import { chainOf } from '../../src/domain/structura/post-view'
import type { Telemetry } from '../../src/domain/control/types'
import { at, controlStore, countedStore, setControl } from './helpers'

const surgeStore = (strength = 0.2) => {
  const s = controlStore()
  setControl(s, { surges: [{ id: 's', sector_id: 'sector-1', started_at: at(22, 0).toISOString(), strength }] })
  return s
}
const NOW = at(22, 14)
const crowded = (store = surgeStore()) => issuesAt(store, NOW).find((i) => i.key === 'sector_aglomerat:sector-1')

describe('pragurile', () => {
  const base = telemetryAt(controlStore(), at(22, 14))
  const withFill = (fill: number): Telemetry => ({ ...base, sectors: base.sectors.map((s, i) => (i === 0 ? { ...s, fill } : { ...s, fill: 0.1 })), gates: base.gates.map((g) => ({ ...g, queue: 0 })), bars: base.bars.map((b) => ({ ...b, stock: 0.9 })), stands: base.stands.map((b) => ({ ...b, stock: 0.9 })), sanitary: base.sanitary.map((b) => ({ ...b, status: 'ok' as const })) })
  const sev = (t: Telemetry, kind: string) => readings(t).find((r) => r.kind === kind)?.severity ?? 0

  it('sectorul: 0,85 dă gravitatea 2 și 0,95 gravitatea 3', () => {
    expect(sev(withFill(THRESHOLDS.sector.s2 - 0.001), 'sector_aglomerat')).toBe(0)
    expect(sev(withFill(THRESHOLDS.sector.s2), 'sector_aglomerat')).toBe(2)
    expect(sev(withFill(THRESHOLDS.sector.s3), 'sector_aglomerat')).toBe(3)
  })

  it('coada la poartă, stocul și blocul sanitar', () => {
    const t = withFill(0.3)
    const queue = (n: number) => ({ ...t, gates: t.gates.map((g, i) => (i === 0 ? { ...g, queue: n } : g)) })
    expect(sev(queue(THRESHOLDS.gate_queue.s2 - 1), 'coada_poarta')).toBe(0)
    expect(sev(queue(THRESHOLDS.gate_queue.s2), 'coada_poarta')).toBe(2)
    expect(sev(queue(THRESHOLDS.gate_queue.s3), 'coada_poarta')).toBe(3)
    const stock = (v: number) => ({ ...t, bars: t.bars.map((b, i) => (i === 0 ? { ...b, stock: v } : b)) })
    expect(sev(stock(0.2), 'stoc_scazut')).toBe(0)
    expect(sev(stock(0.19), 'stoc_scazut')).toBe(2)
    expect(sev(stock(0.09), 'stoc_scazut')).toBe(3)
    const block = (status: 'ok' | 'aglomerat' | 'indisponibil') => ({ ...t, sanitary: t.sanitary.map((b, i) => (i === 0 ? { ...b, status } : b)) })
    expect(sev(block('aglomerat'), 'bloc_sanitar')).toBe(0)
    expect(sev(block('indisponibil'), 'bloc_sanitar')).toBe(3)
  })
})

describe('problemele', () => {
  it('fără șuvoi, la ora vârfului, nimic nu lipsește din formă: sunt sortate, cu gravitate și cheie unică', () => {
    const list = issuesAt(controlStore(), at(22, 14))
    expect(new Set(list.map((i) => i.key)).size).toBe(list.length)
    for (let i = 1; i < list.length; i++) expect(list[i - 1].severity).toBeGreaterThanOrEqual(list[i].severity)
    for (const i of list) expect([1, 2, 3]).toContain(i.severity)
  })

  it('un șuvoi pe un sector deschide problema „sector aglomerat”, cu de când și titlu', () => {
    const issue = crowded() as NonNullable<ReturnType<typeof crowded>>
    expect(issue).toBeDefined()
    expect(issue.severity).toBeGreaterThanOrEqual(2)
    expect(issue.headline).toMatch(/^Zona Beach, Please! Stage e plin în proporție de \d+%/)
    expect(Date.parse(issue.since)).toBeLessThanOrEqual(NOW.getTime())
    expect(Date.parse(issue.since)).toBeGreaterThanOrEqual(at(22, 0).getTime() - 125 * 60_000)
  })

  it('lanțul: posturi de tură de la sector, un post de crowd management și un decident deasupra lor', () => {
    const store = surgeStore()
    const issue = crowded(store) as NonNullable<ReturnType<typeof crowded>>
    const duty = new Set(onDuty(store, NOW).map((p) => p.id))
    const { noticed_by, first_responder, coordinates_with, decides, informed } = issue.chain
    expect(noticed_by).not.toBeNull()
    expect(duty.has(noticed_by!.id)).toBe(true)
    expect(noticed_by!.work_point_id).toBe('sector-1')
    expect(noticed_by!.department_id).toBe('dep-47')
    expect(first_responder).not.toBeNull()
    expect(coordinates_with.some((p) => p.department_id === 'dep-47')).toBe(true)
    expect(coordinates_with.some((p) => p.title === 'Manager Event Control')).toBe(true)
    expect(decides).not.toBeNull()
    expect(chainOf(store, noticed_by!).some((p) => p.id === decides!.id)).toBe(true)
    expect(informed.length).toBeGreaterThan(0)
    // nimeni nu apare de două ori în lanț
    const ids = [noticed_by, first_responder, decides, ...coordinates_with, ...informed].map((p) => p?.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('o problemă gravă (3) se hotărăște mai sus decât una de gravitate 2', () => {
    const low = crowded(surgeStore(0.08))
    const high = crowded(surgeStore(0.5)) as NonNullable<ReturnType<typeof crowded>>
    expect(high.severity).toBe(3)
    expect(high.chain.decides?.level).toBe('director_directie')
    if (low && low.severity === 2) expect(low.chain.decides?.level).toBe('sef_departament')
  })

  it('acțiunile pentru un sector: echipă numită pe nume, anunț, volum redus, trecere, fiecare cu efectul în cuvinte', () => {
    const issue = crowded() as NonNullable<ReturnType<typeof crowded>>
    const kinds = issue.suggested_actions.map((a) => a.kind)
    expect(kinds).toEqual(expect.arrayContaining(['trimite_echipa', 'anunt', 'volum_redus', 'deschide_trecere']))
    const team = issue.suggested_actions.find((a) => a.kind === 'trimite_echipa')!
    expect(team.people.length).toBeGreaterThan(0)
    expect(team.people.length).toBeLessThanOrEqual(4)
    for (const p of team.people) {
      expect(p.holder).toBeTruthy()
      expect(p.from_work_point_id).not.toBe('sector-1')
    }
    expect(team.effect).toMatch(/^scade umplerea cu aproximativ \d+ puncte în 6 minute$/)
    expect(team.stay_behind).toBeGreaterThanOrEqual(0)
    for (const a of issue.suggested_actions) expect(a.effect.length).toBeGreaterThan(10)
    expect(issue.suggested_actions.find((a) => a.kind === 'volum_redus')?.label).toMatch(/Beach, Please! Stage/)
  })

  it('stocul scăzut are reaprovizionare cu postul de logistică numit; coada la poartă, un culoar', () => {
    const store = controlStore()
    const all = [at(18, 40), at(22, 40), at(23, 40)].flatMap((t) => issuesAt(store, t))
    const stock = all.find((i) => i.kind === 'stoc_scazut')
    expect(stock).toBeDefined()
    expect(stock!.suggested_actions.map((a) => a.kind)).toEqual(['reaprovizionare'])
    expect(stock!.suggested_actions[0].people[0].title).toMatch(/Coordonator/)
    const gate = issuesAt(store, at(18, 40)).find((i) => i.kind === 'coada_poarta')
    expect(gate?.suggested_actions[0].kind).toBe('deschide_culoar')
  })

  it('blocul sanitar indisponibil are lanțul procedurii live 5', () => {
    const issue = issuesAt(controlStore(), at(21, 30)).find((i) => i.key === 'bloc_sanitar:bloc-sanitar-5')
    expect(issue).toBeDefined()
    expect(issue!.procedure_id).toBe('proc-5')
    expect(issue!.chain.decides?.title).toBe('Manager facilități sanitare')
    expect(issue!.suggested_actions[0].kind).toBe('cheama_service')
  })

  it('o problemă dispare singură când cifrele coboară sub prag', () => {
    const store = surgeStore()
    expect(crowded(store)).toBeDefined()
    expect(issuesAt(store, at(23, 59)).some((i) => i.key === 'sector_aglomerat:sector-1')).toBe(false)
  })

  it('citirea nu scrie în stocare', () => {
    const c = countedStore()
    setControl(c.store, { surges: [{ id: 's', sector_id: 'sector-1', started_at: at(22, 0).toISOString(), strength: 0.2 }] })
    c.reset()
    issuesAt(c.store, NOW)
    expect(c.changes()).toBe(0)
  })
})
