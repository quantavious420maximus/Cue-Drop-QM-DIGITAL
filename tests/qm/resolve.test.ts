import { describe, expect, it } from 'vitest'
import { namedPlaces } from '../../src/domain/qm/context'
import { findPlace } from '../../src/domain/qm/engine'
import { countIn, matchTitles, normalize, resolveDepartment, resolvePlace, whichOne } from '../../src/domain/qm/resolve'
import { controlStore } from './helpers'

const store = controlStore()
const places = namedPlaces(store)
const departments = [...store.departments.values()]
const place = (text: string) => resolvePlace(text, places)

describe('numele locurilor, spuse așa cum le spune lumea', () => {
  it('scoate diacriticele și semnele', () => {
    expect(normalize('  Șa-ța, Țară! ')).toBe('sa ta tara')
  })
  it('„nord-vest” și „intrarea de nord” sunt intrarea de nord-vest, nu fast lane-ul', () => {
    for (const said of ['nord-vest', 'nord vest', 'intrarea de nord', 'poarta de nord', 'Intrarea de nord-vest']) expect(place(said).chosen?.id, said).toBe('poarta-1')
    expect(place('fast lane nord-vest').chosen?.id).toBe('poarta-2')
    expect(place('sud-est').chosen?.id).toBe('poarta-3')
  })
  it('un fel de loc și un număr numesc locul acela', () => {
    expect(place('bar 3').chosen?.id).toBe('bar-3')
    expect(place('barul 6').chosen?.id).toBe('bar-6')
    expect(place('Scena 2').chosen?.id).toBe('scena-2')
    expect(place('sectorul 1').chosen?.id).toBe('sector-1')
    expect(place('poarta 4').chosen?.id).toBe('poarta-4')
  })
  it('„scena mare” și numele ei sunt Scena 1', () => {
    expect(place('scena mare').chosen?.id).toBe('scena-1')
    expect(place('beach please').chosen?.id).toBe('scena-1')
    expect(place('Nibiru Arena').chosen?.id).toBe('scena-3')
  })
  it('când sunt mai multe, nu alege: întoarce candidații și o întrebare scurtă', () => {
    const r = place('nibiru')
    expect(r.chosen).toBeNull()
    expect(r.ambiguous).toBe(true)
    expect(r.candidates.length).toBeGreaterThanOrEqual(2)
    const q = whichOne(r.candidates)
    expect(q).toMatch(/^Te referi la .+ sau .+\?$/)
    expect(q.split(' ').length).toBeLessThan(25)
  })
  it('un loc care nu există nu se inventează', () => {
    const r = place('pe lună')
    expect(r.chosen).toBeNull()
    expect(r.ambiguous).toBe(false)
  })
  it('găsește locul în mijlocul unei propoziții și lasă restul', () => {
    const f = findPlace('trimite 2 de la securitate la intrarea de nord', places)
    expect(f?.resolution.chosen?.id).toBe('poarta-1')
    expect(f?.rest).toContain('securitate')
  })
})

describe('departamente și roluri', () => {
  const dep = (text: string) => resolveDepartment(text, departments).chosen?.id
  it('sinonime', () => {
    expect(dep('securitate')).toBe('dep-46')
    expect(dep('agenți de pază')).toBe('dep-46')
    expect(dep('crowd management')).toBe('dep-47')
    expect(dep('paramedici')).toBe('dep-49')
    expect(dep('baruri')).toBe('dep-60')
    expect(dep('departamentul 46')).toBe('dep-46')
  })
  it('un titlu de post, fără diacritice', () => {
    const titles = [...new Set([...store.posts.values()].map((p) => p.title))]
    expect(matchTitles('barmani', titles).some((t) => /barman/i.test(t))).toBe(true)
  })
})

describe('numere din vorbire', () => {
  it('cifre și cuvinte de la unu la zece', () => {
    expect(countIn('trimite 3 oameni')).toBe(3)
    expect(countIn('trimite doi oameni')).toBe(2)
    expect(countIn('trimite cinci')).toBe(5)
    expect(countIn('trimite oameni')).toBeNull()
  })
})
