import { describe, expect, it } from 'vitest'
import { aggregate } from '../../src/domain/locatie/cells'
import { hasConsent, recordOf, setConsent, setDemoOutside, DEMO_NOTE } from '../../src/domain/locatie/consent'
import { insidePerimeter, perimeterZones } from '../../src/domain/locatie/perimeter'
import { activeShare, CELL, MIN_CELL, populationAt, positionAt } from '../../src/domain/locatie/population'
import { queueOf, queuesAt } from '../../src/domain/locatie/queues'
import { organizerLocation } from '../../src/domain/locatie/organizer'
import { participantView } from '../../src/domain/locatie/participant'
import { telemetryAt } from '../../src/domain/control/telemetry'
import { at, controlStore, countedStore } from '../control/helpers'

const HOURS: [number, number][] = [[14, 30], [16, 0], [18, 30], [21, 0], [22, 30], [24, 30], [27, 0]]

describe('perimetrul', () => {
  const store = controlStore()
  const zones = perimeterZones(store)

  it('cuprinde festivalul, campingul, cele două parcări, stația de autocare și drop-off, nimic altceva', () => {
    expect(zones.map((z) => z.id).sort()).toEqual(['zona:autobuze', 'zona:camping', 'zona:drop-off', 'zona:parcare-mare', 'zona:parcare-mica', 'zona:perimetru'])
  })

  it('un punct din fiecare zonă e înăuntru, iar heliportul, șoseaua, marea și golul dintre camping și festival nu', () => {
    for (const [x, z] of [[50, 50], [20, -10], [-40, -20], [-60, -2], [-19, -5], [-25, 4]]) expect(insidePerimeter(zones, x, z), `${x},${z}`).toBe(true)
    for (const [x, z] of [[-38, -4], [-74.5, 40], [120, 50], [20, -2], [-5, 50], [101, 50]]) expect(insidePerimeter(zones, x, z), `${x},${z}`).toBe(false)
  })
})

describe('cota cu locația activă', () => {
  it('stă între 35% și 55% la orice oră a zilei de festival și e mai mare noaptea decât după-amiaza', () => {
    for (let m = 360; m <= 1800; m += 5) {
      const s = activeShare(m)
      expect(s).toBeGreaterThanOrEqual(0.35)
      expect(s).toBeLessThanOrEqual(0.55)
    }
    expect(activeShare(22 * 60)).toBeGreaterThan(activeShare(15 * 60))
    expect(activeShare(22 * 60)).toBeCloseTo(0.55, 2)
  })
})

describe('simularea pe celule', () => {
  const store = controlStore()

  it('niciun centru de celulă nu e în afara perimetrului, la nicio oră', () => {
    const zones = perimeterZones(store)
    for (const [h, m] of HOURS) {
      const pop = populationAt(store, at(h, m))
      expect(pop.raw.length).toBeGreaterThan(0)
      for (const c of pop.raw) expect(insidePerimeter(zones, c.x, c.z), `${h}:${m} ${c.x},${c.z}`).toBe(true)
    }
  })

  it('oamenii din festival cu locația activă sunt cota orei din oamenii din incintă, din aceeași telemetrie ca sectoarele', () => {
    for (const [h, m] of HOURS.slice(2)) {
      const when = at(h, m)
      const t = telemetryAt(store, when)
      const pop = populationAt(store, when, t)
      expect(pop.inside).toBe(t.totals.inside)
      const festival = pop.raw.filter((c) => c.x >= 0 && c.x <= 100 && c.z >= 0 && c.z <= 100).reduce((n, c) => n + c.n, 0)
      expect(Math.abs(festival - t.totals.inside * pop.share)).toBeLessThan(2)
      expect(pop.share).toBeGreaterThanOrEqual(0.35)
      expect(pop.share).toBeLessThanOrEqual(0.55)
    }
  })

  it('o celulă cu mai puțin de 20 de oameni nu se arată niciodată, iar totalul numără și ce e ascuns', () => {
    let sawHidden = false
    for (const [h, m] of HOURS) {
      const pop = populationAt(store, at(h, m))
      const agg = aggregate(pop)
      for (const c of agg.cells) expect(c.n).toBeGreaterThanOrEqual(MIN_CELL)
      if (agg.hidden_cells > 0) sawHidden = true
      const all = pop.raw.reduce((n, c) => n + Math.round(c.n), 0)
      expect(agg.active === null || agg.active === all).toBe(true)
    }
    expect(sawHidden).toBe(true)
  })

  it('o populație mică ascunde tot: sub 20 de oameni în total nu iese niciun total', () => {
    const agg = aggregate({ raw: [{ x: 2, z: 2, n: 9.4 }, { x: 6, z: 2, n: 8.2 }] })
    expect(agg).toEqual({ cells: [], hidden_cells: 2, active: null })
    const edge = aggregate({ raw: [{ x: 2, z: 2, n: 19.4 }, { x: 6, z: 2, n: 20.4 }] })
    expect(edge.cells).toEqual([{ x: 6, z: 2, n: 20 }])
  })

  it('pozițiile simulate sunt înăuntrul perimetrului sau lipsesc, și lipsesc când participantul a ieșit pe poartă', () => {
    const zones = perimeterZones(store)
    let outside = 0
    let inside = 0
    for (const [h, m] of HOURS) {
      const pop = populationAt(store, at(h, m))
      for (let k = 0; k < 150; k++) {
        const p = positionAt(pop, `cheie-${k}`)
        if (p === null) outside++
        else {
          inside++
          expect(insidePerimeter(zones, p.x, p.z)).toBe(true)
        }
        expect(positionAt(pop, `cheie-${k}`, true)).toBeNull()
      }
    }
    expect(inside).toBeGreaterThan(outside)
    expect(outside).toBeGreaterThan(0)
  })

  it('aceeași cheie, aceeași clipă: aceeași poziție', () => {
    const pop = populationAt(store, at(21, 0))
    expect(positionAt(pop, 'ana')).toEqual(positionAt(pop, 'ana'))
  })

  it('celulele au latura CELL', () => {
    const pop = populationAt(store, at(21, 0))
    for (const c of pop.raw) expect(Math.abs(((c.x - CELL / 2) / CELL) % 1)).toBe(0)
  })
})

describe('acordul', () => {
  it('pornește oprit; Da și Nu sunt egale, iar retragerea oprește locația și ofertele din ea', () => {
    const store = controlStore()
    const now = at(20, 0)
    expect(hasConsent(store, 'a@example.test', 'locatie')).toBe(false)
    expect(setConsent(store, 'a@example.test', 'locatie', true, now).ok).toBe(true)
    expect(setConsent(store, 'a@example.test', 'oferte', true, now).ok).toBe(true)
    expect(hasConsent(store, 'a@example.test', 'oferte')).toBe(true)
    setConsent(store, 'a@example.test', 'locatie', false, at(20, 5))
    const r = recordOf(store, 'a@example.test')
    expect(r?.locatie).toMatchObject({ on: false, withdrawn_at: at(20, 5).toISOString() })
    expect(r?.oferte.on).toBe(false)
    expect(setConsent(store, 'a@example.test', 'nu-exista', true, now).ok).toBe(false)
  })

  it('un „Nu” dat de la început nu scrie nimic în jurnal, iar fiecare schimbare scrie o linie fără adresă și fără poziție', () => {
    const store = controlStore()
    const before = store.journal.all().length
    setConsent(store, 'b@example.test', 'locatie', false, at(20, 0))
    expect(store.journal.all().length).toBe(before)
    setConsent(store, 'b@example.test', 'locatie', true, at(20, 1))
    setConsent(store, 'b@example.test', 'locatie', false, at(20, 2))
    const lines = store.journal.all().slice(before)
    expect(lines.map((l) => l.type)).toEqual(['locatie.acord_dat', 'locatie.acord_retras'])
    for (const l of lines) {
      expect(JSON.stringify(l)).not.toContain('b@example.test')
      expect(Object.keys(l.data)).toEqual(['kind'])
    }
  })

  it('textele de acord poartă nota de demo', () => {
    const view = participantView(controlStore(), 'c@example.test', at(20, 0))
    expect(view.note).toBe(DEMO_NOTE)
    expect(view.note).toBe('text de demo, neverificat juridic')
    expect(view.consents.map((c) => c.kind)).toEqual(['locatie', 'oferte'])
    for (const c of view.consents) expect(`${c.yes} ${c.no}`).toMatch(/Da.*Nu/)
  })
})

describe('fără acord', () => {
  it('participantul primește textele și ce pierde, și nicio hartă, coadă, prieten sau poziție', () => {
    const store = controlStore()
    const v = participantView(store, 'd@example.test', at(21, 0))
    expect(v.active).toBe(false)
    expect(v.me).toEqual({ status: 'oprit', x: null, z: null, zone: null, message: null })
    expect(v.heat).toEqual([])
    expect(v.queues).toEqual([])
    expect(v.friends).toEqual([])
    expect(v.lost.length).toBeGreaterThan(2)
  })
})

describe('ieșirea din perimetru', () => {
  it('cu locația pornită și ieșit pe poartă, vede un mesaj clar și nicio poziție', () => {
    const store = controlStore()
    setConsent(store, 'e@example.test', 'locatie', true, at(21, 0))
    expect(participantView(store, 'e@example.test', at(21, 0)).me.status).toMatch(/in_/)
    setDemoOutside(store, 'e@example.test', true, at(21, 0))
    const v = participantView(store, 'e@example.test', at(21, 0))
    expect(v.me).toMatchObject({ status: 'in_afara', x: null, z: null })
    expect(v.me.message).toMatch(/în afara perimetrului/)
    setDemoOutside(store, 'e@example.test', false, at(21, 0))
    expect(participantView(store, 'e@example.test', at(21, 0)).me.status).toBe('in_perimetru')
  })
})

describe('cozile', () => {
  it('cresc cu plățile pe minut și sunt aceleași, oricâți participanți ar avea locația pornită', () => {
    const slow = queueOf('bar', 500)
    const busy = queueOf('bar', 6000)
    expect(busy.wait_min).toBeGreaterThan(slow.wait_min)
    expect(busy.queue).toBeGreaterThan(slow.queue)
    expect(busy.per_minute).toBeGreaterThan(slow.per_minute)
    expect(queueOf('bar', 1e9).wait_min).toBeLessThanOrEqual(20)
    const store = controlStore()
    const now = at(22, 0)
    const t = telemetryAt(store, now)
    const before = JSON.stringify(queuesAt(store, t))
    for (let i = 0; i < 12; i++) setConsent(store, `p${i}@example.test`, 'locatie', true, now)
    expect(JSON.stringify(queuesAt(store, t))).toBe(before)
    expect(queuesAt(store, t).map((q) => q.kind)).toEqual(expect.arrayContaining(['bar', 'toalete', 'topup']))
  })

  it('cozile din vederea participantului vin din telemetrie, nu din poziția lui', () => {
    const store = controlStore()
    setConsent(store, 'f@example.test', 'locatie', true, at(22, 0))
    setConsent(store, 'g@example.test', 'locatie', true, at(22, 0))
    const a = participantView(store, 'f@example.test', at(22, 0))
    const b = participantView(store, 'g@example.test', at(22, 0))
    expect(a.queues.length).toBeGreaterThan(8)
    expect(JSON.stringify(a.queues)).toBe(JSON.stringify(b.queues))
  })
})

describe('citirea nu scrie', () => {
  it('vederea participantului, harta organizatorului și populația lasă stocarea neschimbată', () => {
    const c = countedStore()
    setConsent(c.store, 'h@example.test', 'locatie', true, at(21, 0))
    c.reset()
    participantView(c.store, 'h@example.test', at(21, 0))
    participantView(c.store, 'nou@example.test', at(21, 0))
    organizerLocation(c.store, at(21, 0), true)
    expect(c.changes()).toBe(0)
  })
})
