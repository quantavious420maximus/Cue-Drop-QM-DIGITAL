import { describe, expect, it } from 'vitest'
import { DAY_LABELS, instantOf } from '../../src/domain/control/programme'
import { controlClock, controlState } from '../../src/domain/control/state'
import { setDemoClock } from '../../src/domain/control/take'
import { ALL_SCOPE, scopeOf } from '../../src/domain/control/scope'
import { controlView } from '../../src/domain/control/view'
import { controlStore, countedStore } from './helpers'

const REAL = new Date('2026-11-26T12:00:00Z')

describe('ceasul demo: o zi a festivalului și o oră', () => {
  it('alegerea pune momentul simulat în interiorul zilei alese, inclusiv după miezul nopții', () => {
    const s = controlStore()
    const r = setDemoClock(s, { day: '2026-07-11', minute: 25 * 60 + 30 }, REAL)
    expect(r.ok).toBe(true)
    expect(controlClock(s, REAL).toISOString()).toBe('2026-07-12T01:30:00.000Z')
    const v = controlView(s, REAL, ALL_SCOPE, null)
    expect(v.programme.day).toBe('2026-07-11')
    expect(v.programme.day_label).toBe('Sâmbătă 11 iulie')
    expect(v.programme.replay).toBe(false)
    expect(v.programme.real_clock).toBe(false)
    expect(v.clock).toBe('01:30')
  })

  it('merge pe oricare dintre cele cinci zile și revine la ora reală', () => {
    const s = controlStore()
    for (const day of Object.keys(DAY_LABELS)) {
      expect(setDemoClock(s, { day, minute: 20 * 60 }, REAL).ok).toBe(true)
      expect(controlClock(s, REAL).toISOString()).toBe(instantOf(day, 20 * 60).toISOString())
    }
    expect(setDemoClock(s, null, REAL).ok).toBe(true)
    expect(controlState(s).clock_offset_min).toBe(0)
    const v = controlView(s, REAL, ALL_SCOPE, null)
    expect(v.programme.real_clock).toBe(true)
    expect(v.programme.replay).toBe(true)
  })

  it('refuză o zi din afara festivalului și o oră din afara zilei', () => {
    const s = controlStore()
    expect(setDemoClock(s, { day: '2026-07-13', minute: 20 * 60 }, REAL)).toMatchObject({ ok: false, errors: [{ code: 'BAD_DAY' }] })
    expect(setDemoClock(s, { day: '2026-07-09', minute: 9 * 60 }, REAL)).toMatchObject({ ok: false, errors: [{ code: 'BAD_HOUR' }] })
    expect(setDemoClock(s, { day: '2026-07-09', minute: 31 * 60 }, REAL)).toMatchObject({ ok: false, errors: [{ code: 'BAD_HOUR' }] })
    expect(controlState(s).clock_offset_min).toBe(0)
  })

  it('scrie o singură dată în jurnal și nu rescrie dacă alegerea e aceeași', () => {
    const c = countedStore()
    setDemoClock(c.store, { day: '2026-07-10', minute: 21 * 60 }, REAL)
    const events = c.store.journal.all().filter((e) => e.type === 'control.clock_set')
    expect(events).toHaveLength(1)
    c.reset()
    setDemoClock(c.store, { day: '2026-07-10', minute: 21 * 60 }, REAL)
    expect(c.changes()).toBe(0)
  })
})

describe('programul în ce citește ecranul', () => {
  const s = controlStore()

  it('sâmbătă 11 iulie, 01:30: pe scena mare cântă Future, urmează Che; Essence și Nibiru la fel din program', () => {
    setDemoClock(s, { day: '2026-07-11', minute: 25 * 60 + 30 }, REAL)
    const v = controlView(s, REAL, ALL_SCOPE, null)
    const st = (id: string) => v.programme.stages.find((x) => x.id === id)!
    expect(st('scena-1').now?.artist).toBe('Future')
    expect(st('scena-1').next?.artist).toBe('Che')
    expect(st('scena-2').now?.artist).toBe('Maximilian')
    expect(st('scena-3').now?.artist).toBe('Dansen')
    expect(st('scena-1').published).toBe(true)
    expect(st('scena-1').now?.endEstimated).toBe(true)
  })

  it('scenele 4 la 6 n-au program publicat, miercuri 8 iulie scena mare și Nibiru n-au nimic, cu programul zilei pe fiecare scenă', () => {
    setDemoClock(s, { day: '2026-07-08', minute: 20 * 60 }, REAL)
    const v = controlView(s, REAL, ALL_SCOPE, null)
    for (const id of ['scena-4', 'scena-5', 'scena-6']) expect(v.programme.stages.find((x) => x.id === id)).toMatchObject({ published: false, now: null, next: null })
    expect(v.programme.stages.find((x) => x.id === 'scena-1')).toMatchObject({ published: true, now: null, next: null })
    expect(v.programme.acts['scena-1']).toEqual([])
    expect(v.programme.acts['scena-2'].length).toBe(12)
    expect(v.programme.acts['scena-2'][0]).toMatchObject({ artist: 'Dulka', start: '18:00', end: '18:40', endEstimated: true })
    expect(v.programme.source).toBe('Sursa programului: presă, ediția 2026 (8 până la 12 iulie 2026), reluată în demo. Programul demo al ediției 2027 e în Logistică.')
    expect(v.programme.gates).toMatchObject({ open: '14:00', close: '06:00', label: 'oră de demo' })
  })

  it('cronologia aminteşte începuturile de set, pentru toți cei cu domeniul întreg', () => {
    setDemoClock(s, { day: '2026-07-09', minute: 25 * 60 + 25 }, REAL)
    const v = controlView(s, REAL, ALL_SCOPE, null)
    expect(v.timeline.some((t) => /Playboi Carti/.test(t.detail) && /^Începe/.test(t.title))).toBe(true)
    const bars = controlView(s, REAL, scopeOf(s, 'F60')!, 'F60')
    expect(bars.timeline.every((t) => !/^Începe/.test(t.title))).toBe(true)
  })

  it('citirea nu scrie', () => {
    const c = countedStore()
    c.reset()
    controlView(c.store, REAL, ALL_SCOPE, null)
    expect(c.changes()).toBe(0)
  })
})
