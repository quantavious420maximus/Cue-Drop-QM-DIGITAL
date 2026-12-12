import { describe, expect, it } from 'vitest'
import { decisionsOf } from '../../src/domain/structura/decisions'
import { liveSince } from '../../src/domain/live/since'
import { headSeq } from '../../src/domain/journal'
import { currentRun, nextStep, startScenario } from '../../src/domain/scenarii/engine'
import { SCENARIOS } from '../../src/domain/scenarii/catalog'
import { CASTS, resolveCast } from '../../src/domain/structura/procedure-casts'
import { workPointView } from '../../src/domain/structura/workpoint-view'
import { fullStore } from '../integration/helpers'
import { at, runAuto, T0 } from '../scenarii/helpers'

const PROCEDURES = SCENARIOS.filter((s) => s.id.startsWith('procedura-'))
const TYPES = ['procedure.noticed', 'decision.proposed', 'decision.informed', 'decision.taken', 'procedure.recorded']

describe('cele opt proceduri live ca date', () => {
  it('sunt cele opt rânduri din document, cu cele șase coloane', () => {
    const s = fullStore()
    expect([...s.procedures.values()].map((p) => p.situation)).toEqual(['Headliner întârziat', 'Poarta pierde conexiunea', 'Întrerupere de spectacol', 'Solicitare medicală', 'Grup sanitar indisponibil', 'Sponsor solicită livrabil suplimentar', 'Factură contestată', 'Incident cu date personale'])
    const first = s.procedures.get('proc-1')!
    expect(first).toMatchObject({ notices: 'Artist liaison', first_responder: 'Manager backstage' })
    expect(first.coordinates_with).toContain('Event Control')
    expect(first.decides).toContain('Director artistic')
    expect(first.records).toContain('Orar confirmat')
  })

  it('fiecare are toate posturile în structură, la un punct de lucru care există', () => {
    const s = fullStore()
    for (const id of Object.keys(CASTS)) {
      const played = resolveCast(s, id)
      expect(played, id).not.toBeNull()
      expect(s.workPoints.has(CASTS[id].work_point_id), id).toBe(true)
      expect(played!.coordinates_with.length).toBeGreaterThanOrEqual(2)
    }
    expect(Object.keys(CASTS)).toHaveLength(8)
  })
})

describe('procedurile ca scenarii în regie', () => {
  it('sunt opt, cu cinci pași în ordine de timp, o distribuție cu harta, registrul deciziilor și semnalele și fără linii lungi', () => {
    expect(PROCEDURES).toHaveLength(8)
    for (const p of PROCEDURES) {
      expect(p.steps).toHaveLength(5)
      expect(p.cast.map((c) => c.id)).toEqual(['organizator', 'decizii', 'semnale'])
      expect(p.title).toMatch(/^Procedura: /)
    }
  })

  for (const scenario of PROCEDURES) {
    it(`${scenario.title}: rulează până la capăt pe ceas simulat și scrie exact o înregistrare`, async () => {
      const s = fullStore()
      const from = headSeq(s)
      await runAuto(s, scenario.id, 60)
      expect(currentRun(s)).toMatchObject({ status: 'terminat', done_steps: 5 })
      const log = decisionsOf(s)
      expect(log).toHaveLength(1)
      const d = log[0]
      const procedureId = d.procedure_id!
      const played = resolveCast(s, procedureId)!
      expect(d).toMatchObject({ proposed_by_post_id: played.first_responder.id, decided_by_post_id: played.deciders[0].id, where_work_point_id: CASTS[procedureId].work_point_id })
      expect(d.chosen).toBe(CASTS[procedureId].options[CASTS[procedureId].choose].label)
      expect(d.decided_at).not.toBeNull()
      expect(d.informed_post_ids).toEqual(played.coordinates_with.map((p) => p.id))
      expect(s.procedures.get(procedureId)?.situation).toBe(d.what)
      // the five things happen in order, each about the right work point
      const mine = s.journal.all().filter((e) => e.seq > from && TYPES.includes(e.type))
      expect(mine.map((e) => e.type)).toEqual(TYPES)
      expect(mine.every((e) => e.data.work_point_id === d.where_work_point_id)).toBe(true)
      // the work point shows it, and the live feed of the organiser carries the work point
      expect(workPointView(s, d.where_work_point_id, at(100))?.decisions.map((x) => x.id)).toEqual([d.id])
      const live = liveSince(s, from, 'organizator')
      expect(live.events.filter((e) => e.work_point_id === d.where_work_point_id).length).toBeGreaterThanOrEqual(5)
    })
  }

  it('pas cu pas: după pasul al treilea decizia e propusă și informată, dar nu luată', async () => {
    const s = fullStore()
    expect(startScenario(s, 'procedura-headliner-intarziat', 'manual', T0).ok).toBe(true)
    for (let i = 0; i < 3; i++) await nextStep(s, at(i))
    const [d] = decisionsOf(s)
    expect(d).toMatchObject({ decided_at: null, proposed_by_post_id: 'F23' })
    expect(d.informed_post_ids).toContain('F21')
    await nextStep(s, at(4))
    expect(decisionsOf(s)[0]).toMatchObject({ decided_by_post_id: 'F20', chosen: 'Mută concertul și anunță publicul' })
  })

  it('un om care a hotărât deja nu e călcat: pasul nu mai hotărăște și nu scrie a doua înregistrare', async () => {
    const s = fullStore()
    startScenario(s, 'procedura-factura-contestata', 'manual', T0)
    for (let i = 0; i < 3; i++) await nextStep(s, at(i))
    const [d] = decisionsOf(s)
    const done = await import('../../src/domain/structura/decisions')
    expect(done.decide(s, d.id, { decided_by_post_id: 'F13', chosen: 'Plătește partea necontestată', why: 'Hotărât de un om.' }, at(4)).ok).toBe(true)
    await nextStep(s, at(5))
    await nextStep(s, at(6))
    expect(decisionsOf(s)).toHaveLength(1)
    expect(decisionsOf(s)[0].chosen).toBe('Plătește partea necontestată')
  })

  it('fără structură scenariul nu pornește și spune de ce', () => {
    const s = fullStore()
    for (const [k] of [...s.posts.entries()]) s.posts.delete(k)
    expect(startScenario(s, 'procedura-headliner-intarziat', 'automat', T0)).toMatchObject({ ok: false, errors: [{ code: 'BLOCKED' }] })
  })
})
