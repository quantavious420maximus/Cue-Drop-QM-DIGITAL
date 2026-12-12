import { describe, expect, it } from 'vitest'
import { createSeededStore, seedEverything } from '../../src/domain/demo-data'
import { restoreSnapshot, takeSnapshot } from '../../src/domain/snapshot'
import { buildStore, createMemoryStore } from '../../src/domain/store'
import { onDuty } from '../../src/domain/structura/duty'
import { LAYOUT } from '../../src/domain/structura/layout'
import { PROVIDER_NAMES } from '../../src/domain/structura/synthetic'
import { seedStructura, SEED_VERSION, SEED_VERSION_KEY } from '../../src/domain/structura/seed'
import { fullStore, genericStore, NOW } from '../integration/helpers'

const at = (hour: number) => new Date(`2026-11-26T${String(hour).padStart(2, '0')}:30:00Z`)

describe('datele de pornire ale structurii', () => {
  it('12 direcții, 84 departamente, 168 subdepartamente, 959 posturi, 48 puncte de lucru, 8 proceduri, exact', () => {
    const s = fullStore()
    expect(s.directions.size).toBe(12)
    expect(s.departments.size).toBe(84)
    expect(s.subdepartments.size).toBe(168)
    expect(s.posts.size).toBe(959)
    expect(s.workPoints.size).toBe(48)
    expect(s.procedures.size).toBe(8)
    expect(s.counters.get(SEED_VERSION_KEY)).toBe(SEED_VERSION)
  })

  it('idempotent: a doua rulare nu schimbă nimic și nu scrie nimic', () => {
    const s = fullStore()
    let writes = 0
    const built = buildStore(() => (writes += 1))
    createSeededStore(built.store, NOW)
    seedEverything(built.store, NOW)
    const before = JSON.stringify(takeSnapshot(built))
    writes = 0
    seedStructura(built.store)
    seedEverything(built.store, NOW)
    expect(writes).toBe(0)
    expect(JSON.stringify(takeSnapshot(built))).toBe(before)
    expect(s.posts.size).toBe(959)
  })

  it('ce a schimbat un organizator rămâne: un departament oprit nu pornește la o nouă rulare', () => {
    const s = fullStore()
    s.departments.set('dep-63', { ...s.departments.get('dep-63')!, enabled: false })
    seedStructura(s)
    expect(s.departments.get('dep-63')?.enabled).toBe(false)
  })

  it('o stocare veche primește structura nouă și o pierde pe cea veche', () => {
    const fresh = buildStore(() => {})
    createSeededStore(fresh.store, NOW)
    seedEverything(fresh.store, NOW)
    const snapshot = takeSnapshot(fresh)
    // what a store saved before this structure looks like: the old collections, the old shapes, no seed version, a stage with the old name and link
    const old = structuredClone(snapshot)
    old.collections.divisions = [['div:tehnic', { id: 'div:tehnic', name: 'Tehnic', covers: 'x' }]]
    old.collections.departments = [['dep:tehnic', { id: 'dep:tehnic', division_id: 'div:tehnic', name: 'Tehnic', head_title: 'Șef', purpose: 'x', enabled: true }]]
    old.collections.subdepartments = [['sub:tehnic:sunet', { id: 'sub:tehnic:sunet', department_id: 'dep:tehnic', name: 'Sunet', coordinator_title: 'c', member_title: 'm', responsibilities: [] }]]
    old.collections.places = [['scena-a', { id: 'scena-a', kind: 'scena', name: 'Beach, Please! Stage', x: 51.2, y: 78.1, manager_assignment_id: null }]]
    old.collections.people = [['persoana:001', { id: 'persoana:001', name: 'Ilinca Pufulescu', synthetic: true }]]
    old.collections.assignments = [['asg:x', { id: 'asg:x', person_id: 'persoana:001', department_id: 'dep:tehnic' }]]
    for (const name of ['directions', 'posts', 'workPoints', 'procedures']) old.collections[name] = []
    old.collections.counters = old.collections.counters.filter(([k]) => k !== SEED_VERSION_KEY)
    old.collections.slots = old.collections.slots.map(([k, v]) => {
      const { work_point_id, ...rest } = v as Record<string, unknown>
      void work_point_id
      return [k, rest.stage === 'Scenă 1' ? { ...rest, stage: 'Beach, Please! Stage', place_id: 'scena-a' } : rest]
    })

    const loaded = buildStore(() => {})
    restoreSnapshot(loaded, old)
    expect(loaded.store.departments.has('dep:tehnic')).toBe(true)
    seedStructura(loaded.store)

    expect(loaded.store.departments.size).toBe(84)
    expect(loaded.store.departments.has('dep:tehnic')).toBe(false)
    expect(loaded.store.subdepartments.has('sub:tehnic:sunet')).toBe(false)
    expect(loaded.store.posts.size).toBe(959)
    expect(loaded.store.workPoints.size).toBe(48)
    expect(loaded.store.counters.get(SEED_VERSION_KEY)).toBe(SEED_VERSION)
    // the old collections are gone from the store and from what is saved next
    for (const gone of ['divisions', 'places', 'people', 'assignments']) {
      expect(gone in loaded.store, gone).toBe(false)
      expect(takeSnapshot(loaded).collections[gone]).toBeUndefined()
    }
    // the programme follows: the stage takes its new name and its link, and the old link is gone
    const stage = [...loaded.store.slots.values()].filter((x) => x.work_point_id === 'scena-1')
    expect(stage.length).toBeGreaterThan(0)
    expect(stage.every((x) => x.stage === 'Beach, Please! Stage' && !('place_id' in x))).toBe(true)
    expect([...loaded.store.slots.values()].some((x) => x.stage === 'Scenă 1')).toBe(false)
  })

  it('o stocare veche fără nimic din structură o primește la prima rulare', () => {
    const s = createSeededStore(createMemoryStore(), NOW)
    seedStructura(s)
    expect(s.posts.size).toBe(959)
  })
})

describe('legăturile dintre posturi', () => {
  it('fiecare șef direct există, în afară de directorul general', () => {
    const s = fullStore()
    const without = [...s.posts.values()].filter((p) => p.boss_id === null)
    expect(without.map((p) => p.id)).toEqual(['DG'])
    for (const p of s.posts.values()) if (p.boss_id !== null) expect(s.posts.has(p.boss_id), `${p.id} -> ${p.boss_id}`).toBe(true)
  })

  it('fiecare lanț de comandă ajunge la directorul general, fără bucle', () => {
    const s = fullStore()
    for (const p of s.posts.values()) {
      const seen = new Set<string>()
      let at = p
      while (at.boss_id !== null) {
        expect(seen.has(at.id), `buclă la ${p.id}`).toBe(false)
        seen.add(at.id)
        at = s.posts.get(at.boss_id)!
      }
      expect(at.id).toBe('DG')
    }
  })

  it('fiecare post are direcție, departament și punct de lucru care există; subdepartamentul lipsește doar la șefi', () => {
    const s = fullStore()
    for (const p of s.posts.values()) {
      expect(s.directions.has(p.direction_id)).toBe(true)
      expect(s.workPoints.has(p.work_point_id)).toBe(true)
      if (p.department_id) expect(s.departments.has(p.department_id)).toBe(true)
      if (p.subdepartment_id) expect(s.subdepartments.has(p.subdepartment_id)).toBe(true)
      else expect(['directie_generala', 'director_directie', 'sef_departament']).toContain(p.level)
    }
    expect([...s.posts.values()].filter((p) => p.level === 'director_directie')).toHaveLength(11)
    expect([...s.posts.values()].filter((p) => p.level === 'sef_departament')).toHaveLength(83)
  })

  it('directorul general conduce direcția 1 și departamentul 01 și apare o singură dată', () => {
    const s = fullStore()
    expect([...s.posts.values()].filter((p) => p.title === 'Director general')).toHaveLength(1)
    expect(s.posts.get('DG')).toMatchObject({ level: 'directie_generala', direction_id: 'dir-1', department_id: 'dep-01', work_point_id: 'central' })
  })
})

describe('datele inventate', () => {
  it('titularii sunt unici, sintetici și nu seamănă a persoane reale', () => {
    const s = fullStore()
    const holders = [...s.posts.values()].map((p) => p.holder)
    expect(new Set(holders).size).toBe(959)
    expect([...s.posts.values()].every((p) => p.synthetic === true && p.holder.trim().split(/\s+/).length === 2)).toBe(true)
  })

  it('înlocuitor de la șeful de echipă în sus, altul decât titularul; execuția nu are', () => {
    const s = fullStore()
    for (const p of s.posts.values()) {
      if (p.level === 'executie') expect(p.substitute).toBeNull()
      else {
        expect(p.substitute, p.id).toBeTruthy()
        expect(p.substitute).not.toBe(p.holder)
      }
    }
  })

  it('angajatorul: Organizatorul la Central, un furnizor inventat pe teren la serviciile externalizate', () => {
    const s = fullStore()
    const posts = [...s.posts.values()]
    expect(posts.filter((p) => p.work_point_id === 'central').every((p) => p.employer === 'Organizator')).toBe(true)
    const providers = new Set(posts.map((p) => p.employer).filter((e) => e !== 'Organizator'))
    // medical staff sit only at the command building in the document, so their provider has no post on the ground
    expect(providers).toEqual(new Set(PROVIDER_NAMES.filter((n) => !n.startsWith('Medic'))))
    expect(PROVIDER_NAMES.every((n) => /Demo/.test(n) && n.endsWith('SRL'))).toBe(true)
    const byDept = (code: string) => posts.filter((p) => p.department_id === `dep-${code}` && p.work_point_id !== 'central')
    expect(new Set(byDept('47').map((p) => p.employer))).toEqual(new Set(['Paza Demo Unu SRL']))
    expect(new Set(byDept('63').map((p) => p.employer))).toEqual(new Set(['Curat Demo Cinci SRL']))
    expect(new Set(byDept('64').map((p) => p.employer))).toEqual(new Set(['Sanitar Demo Șase SRL']))
  })

  it('turele: birou la Central, A, B, C împărțite egal în fiecare alt punct de lucru', () => {
    const s = fullStore()
    const byPoint = new Map<string, string[]>()
    for (const p of s.posts.values()) byPoint.set(p.work_point_id, [...(byPoint.get(p.work_point_id) ?? []), p.shift])
    expect(new Set(byPoint.get('central'))).toEqual(new Set(['birou']))
    for (const [id, shifts] of byPoint) {
      if (id === 'central') continue
      const n = (x: string) => shifts.filter((y) => y === x).length
      expect(shifts.every((x) => ['A', 'B', 'C'].includes(x))).toBe(true)
      expect(Math.max(n('A'), n('B'), n('C')) - Math.min(n('A'), n('B'), n('C')), id).toBeLessThanOrEqual(1)
    }
  })

  it('onDuty respectă orele: A 07 până la 15, B 15 până la 23, C 23 până la 07, birou 09 până la 18', () => {
    const s = fullStore()
    const shiftsAt = (h: number) => new Set(onDuty(s, at(h)).map((p) => p.shift))
    expect(shiftsAt(3)).toEqual(new Set(['C']))
    expect(shiftsAt(8)).toEqual(new Set(['A']))
    expect(shiftsAt(12)).toEqual(new Set(['A', 'birou']))
    expect(shiftsAt(16)).toEqual(new Set(['B', 'birou']))
    expect(shiftsAt(20)).toEqual(new Set(['B']))
    expect(shiftsAt(23)).toEqual(new Set(['C']))
    expect(onDuty(s, new Date('2026-11-26T07:00:00Z')).every((p) => p.shift === 'A' || p.shift === 'birou' === false)).toBe(true)
  })

  it('un departament oprit nu mai are pe nimeni de tură', () => {
    const s = fullStore()
    const before = onDuty(s, at(12)).filter((p) => p.department_id === 'dep-63').length
    expect(before).toBeGreaterThan(0)
    s.departments.set('dep-63', { ...s.departments.get('dep-63')!, enabled: false })
    expect(onDuty(s, at(12)).filter((p) => p.department_id === 'dep-63')).toHaveLength(0)
  })
})

describe('punctele de lucru pe terenul nostru', () => {
  it('au exact pozițiile din dispunerea generică, când aceea e aleasă', () => {
    const s = genericStore()
    expect(LAYOUT.size).toBe(48)
    for (const w of s.workPoints.values()) expect(LAYOUT.get(w.name), w.name).toMatchObject({ kind: w.kind, x: w.x, z: w.z })
    expect(s.workPoints.get('scena-1')).toMatchObject({ x: 50, z: 12, kind: 'scena', display_name: 'Scenă 1' })
    expect(s.workPoints.get('scena-1')?.rect).toBeUndefined()
    expect(s.workPoints.get('central')).toMatchObject({ x: 90, z: 90, kind: 'central' })
    expect(s.workPoints.get('stand-6')).toMatchObject({ x: 42, z: 80 })
    expect(s.workPoints.get('bloc-sanitar-8')).toMatchObject({ x: 64, z: 90 })
  })
})

describe('programul legat de punctele de lucru', () => {
  it('scenele programului poartă numele din dispunerea Beach, Please!, fiecare cu legătura ei', () => {
    const s = fullStore()
    const stages = new Map([...s.slots.values()].map((x) => [x.stage, x.work_point_id]))
    expect(stages).toEqual(new Map([['Beach, Please! Stage', 'scena-1'], ['Essence Stage', 'scena-2'], ['Nibiru Arena', 'scena-3'], ['The Fool Stand-up Comedy', 'scena-4']]))
    expect([...s.slots.values()].map((x) => x.act)).toContain('Trupa Nisipul Cântă')
  })

  it('transporturile și sarcinile unui act poartă punctul lui', () => {
    const s = fullStore()
    expect([...s.transports.values()].some((t) => t.work_point_id === 'scena-1')).toBe(true)
    expect([...s.tasks.values()].filter((t) => t.source.slot_id).every((t) => t.work_point_id === 'scena-1')).toBe(true)
  })
})
