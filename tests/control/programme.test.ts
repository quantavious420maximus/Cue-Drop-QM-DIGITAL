import { describe, expect, it } from 'vitest'
import { DAY_LABELS, FESTIVAL_DAYS, PROGRAMME_SEED_KEY, dayProgramme, festivalDayOf, festivalMinute, instantOf, nowPlaying, playedInstant, programmeActs, programmeDayFor, seedProgramme, setWeight, stageHasProgramme, upNext } from '../../src/domain/control/programme'
import { createMemoryStore } from '../../src/domain/store'
import { controlStore } from './helpers'

const utc = (iso: string): Date => new Date(`${iso}Z`)
const store = controlStore()

describe('programul real, în stocare', () => {
  it('pune cele 134 de seturi cu scenă și oră, fără cele fără scenă sau fără oră, și păstrează sursa', () => {
    expect(store.programme.size).toBe(134)
    const all = [...store.programme.values()]
    expect(all.every((s) => s.source.startsWith('https://'))).toBe(true)
    expect(all.every((s) => ['scena-1', 'scena-2', 'scena-3'].includes(s.stage_id))).toBe(true)
    expect(all.find((s) => s.artist === 'Playboi Carti')).toMatchObject({ day: '2026-07-09', stage_label: 'Main Stage', stage_id: 'scena-1', start: '01:20' })
  })

  it('e versionat: o stocare veche primește programul, una la zi rămâne neatinsă', () => {
    const old = createMemoryStore()
    old.programme.set('vechi', { id: 'vechi', day: '2026-07-08', stage_label: 'Main Stage', stage_id: 'scena-1', artist: 'Vechi', start: '18:00', source: 'x' })
    old.counters.set(PROGRAMME_SEED_KEY, 0)
    seedProgramme(old)
    expect(old.programme.has('vechi')).toBe(false)
    expect(old.programme.size).toBe(134)

    old.programme.delete('bp26-0709-main-0120')
    seedProgramme(old)
    expect(old.programme.size).toBe(133)
  })
})

describe('sfârșituri derivate', () => {
  const acts = programmeActs(store)
  const on = (day: string, stage: string) => acts.filter((a) => a.day === day && a.stage_id === stage)

  it('un set se termină când începe următorul de pe aceeași scenă în aceeași zi, ultimul durează 60 de minute', () => {
    const main = on('2026-07-09', 'scena-1')
    const velea = main.find((a) => a.artist === 'Alex Velea')!
    expect(velea.end).toBe('23:20')
    const last = main[main.length - 1]
    expect(last).toMatchObject({ artist: 'IDK', start: '04:20', end: '05:20' })
  })

  it('fiecare sfârșit derivat e marcat ca estimat, fără excepție', () => {
    expect(acts.length).toBe(134)
    expect(acts.every((a) => a.endEstimated === true)).toBe(true)
  })

  it('orele de după miezul nopții aparțin zilei sub care sunt trecute', () => {
    const carti = acts.find((a) => a.artist === 'Playboi Carti')!
    expect(carti.day).toBe('2026-07-09')
    expect(carti.start_min).toBe(25 * 60 + 20)
    expect(carti.end_min).toBe(26 * 60 + 40)
  })

  it('setul ultimul nu trece de 06:00, nicio scenă nu se suprapune cu ea însăși', () => {
    for (const a of acts) expect(a.start_min).toBeGreaterThanOrEqual(12 * 60)
    for (const a of acts) expect(a.end_min).toBeLessThanOrEqual(30 * 60)
    for (const a of acts) if (a.position + 1 < a.of) expect(acts.find((b) => b.day === a.day && b.stage_id === a.stage_id && b.position === a.position + 1)!.start_min).toBe(a.end_min)
  })
})

describe('ziua festivalului și ora', () => {
  it('ziua se schimbă la 06:00', () => {
    expect(festivalDayOf(utc('2026-07-10T03:00:00'))).toBe('2026-07-09')
    expect(festivalDayOf(utc('2026-07-10T05:59:00'))).toBe('2026-07-09')
    expect(festivalDayOf(utc('2026-07-10T06:00:00'))).toBe('2026-07-10')
    expect(festivalMinute(utc('2026-07-10T01:30:00'))).toBe(25 * 60 + 30)
    expect(festivalMinute(utc('2026-07-10T20:00:00'))).toBe(20 * 60)
  })

  it('ziua și ora aleasă dau un moment în interiorul zilei', () => {
    const at = instantOf('2026-07-11', 25 * 60 + 30)
    expect(at.toISOString()).toBe('2026-07-12T01:30:00.000Z')
    expect(festivalDayOf(at)).toBe('2026-07-11')
  })

  it('cele cinci zile au etichete', () => {
    expect(FESTIVAL_DAYS.map((d) => DAY_LABELS[d])).toEqual(['Miercuri 8 iulie', 'Joi 9 iulie', 'Vineri 10 iulie', 'Sâmbătă 11 iulie', 'Duminică 12 iulie'])
  })

  it('în afara celor cinci zile se reia, pe rând, câte o zi din ele, la aceeași oră', () => {
    const a = programmeDayFor(utc('2026-11-26T20:00:00'))
    const b = programmeDayFor(utc('2026-11-27T20:00:00'))
    expect(a.replay).toBe(true)
    expect(FESTIVAL_DAYS).toContain(a.day)
    expect(b.day).not.toBe(a.day)
    expect(programmeDayFor(utc('2026-07-10T20:00:00'))).toEqual({ day: '2026-07-10', replay: false })
    expect(festivalMinute(playedInstant(utc('2026-11-26T21:30:00')))).toBe(21 * 60 + 30)
  })
})

describe('ce cântă acum, ce urmează, programul zilei', () => {
  it('nowPlaying și upNext, și după miezul nopții', () => {
    expect(nowPlaying(store, 'scena-1', utc('2026-07-09T22:30:00'))?.artist).toBe('Alex Velea')
    expect(upNext(store, 'scena-1', utc('2026-07-09T22:30:00'))?.artist).toBe('Nemzzz')
    // Sâmbătă 11 iulie, ora 01:30 (data calendaristică 12 iulie)
    expect(nowPlaying(store, 'scena-1', utc('2026-07-12T01:30:00'))?.artist).toBe('Future')
    expect(upNext(store, 'scena-1', utc('2026-07-12T01:30:00'))?.artist).toBe('Che')
    expect(nowPlaying(store, 'scena-2', utc('2026-07-08T20:15:00'))?.artist).toBe('DJ Na-No')
  })

  it('înainte de primul set urmează primul, după ultimul nu mai urmează nimic', () => {
    expect(nowPlaying(store, 'scena-1', utc('2026-07-09T17:00:00'))).toBeNull()
    expect(upNext(store, 'scena-1', utc('2026-07-09T17:00:00'))?.artist).toBe('Vanilla')
    expect(upNext(store, 'scena-1', utc('2026-07-10T05:30:00'))).toBeNull()
  })

  it('pe 8 iulie scena mare și Nibiru Arena n-au program, scenele 4 la 6 nu au deloc', () => {
    expect(nowPlaying(store, 'scena-1', utc('2026-07-08T21:00:00'))).toBeNull()
    expect(dayProgramme(store, 'scena-1', '2026-07-08')).toEqual([])
    expect(dayProgramme(store, 'scena-3', '2026-07-08')).toEqual([])
    expect(stageHasProgramme(store, 'scena-1')).toBe(true)
    for (const id of ['scena-4', 'scena-5', 'scena-6']) {
      expect(stageHasProgramme(store, id)).toBe(false)
      expect(nowPlaying(store, id, utc('2026-07-09T23:00:00'))).toBeNull()
    }
  })

  it('programul zilei: în ordine, cu pozițiile', () => {
    const day = dayProgramme(store, 'scena-3', '2026-07-09')
    expect(day.map((a) => a.start)).toEqual(['20:00', '21:10', '22:20', '23:30', '00:40', '01:50', '03:00', '04:10'])
    expect(day[0].position).toBe(0)
    expect(day[7].of).toBe(8)
  })

  it('greutatea vine doar din locul în ordinea scenei mari: seturile târzii cântăresc mai mult', () => {
    const main = dayProgramme(store, 'scena-1', '2026-07-09')
    const w = main.map(setWeight)
    for (let i = 1; i < w.length; i++) expect(w[i]).toBeGreaterThan(w[i - 1])
    expect(setWeight(dayProgramme(store, 'scena-2', '2026-07-09')[0])).toBe(setWeight(dayProgramme(store, 'scena-2', '2026-07-09')[5]))
  })
})
