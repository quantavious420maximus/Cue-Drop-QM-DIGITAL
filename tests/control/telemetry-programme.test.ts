import { describe, expect, it } from 'vitest'
import { PROGRAMME, actsOfDay, attendanceOf, attraction, transits } from '../../src/domain/control/telemetry'
import { telemetryAt } from '../../src/domain/control/telemetry'
import { instantOf } from '../../src/domain/control/programme'
import { controlStore } from './helpers'

const store = controlStore()
/** An instant of a festival day: `h` may pass 24 for the small hours of the next calendar date. */
const day = (d: number, h: number, m = 0): Date => instantOf(`2026-07-${String(d).padStart(2, '0')}`, h * 60 + m)
const audience = (d: Date, stage: string): number => telemetryAt(store, d).stages.find((s) => s.id === stage)?.audience ?? 0

describe('telemetria urmează programul real', () => {
  it('o scenă se umple în cele 30 de minute dinaintea unui set, e plină în timpul lui și se golește în cele 20 de după', () => {
    const acts = actsOfDay(store, day(9, 12))
    const nibiru = acts.find((a) => a.stage_id === 'scena-3' && a.start === 20 * 60)! // DJ Woody, prima de pe Nibiru Arena în acea zi
    expect(attraction(acts, 'scena-3', nibiru.start - 31)).toBe(0)
    expect(attraction(acts, 'scena-3', nibiru.start - 15)).toBeGreaterThan(0)
    expect(attraction(acts, 'scena-3', nibiru.start - 15)).toBeLessThan(attraction(acts, 'scena-3', nibiru.start))
    expect(attraction(acts, 'scena-3', nibiru.start + 10)).toBeCloseTo(nibiru.weight, 5)
    const last = acts.filter((a) => a.stage_id === 'scena-3').at(-1)!
    expect(attraction(acts, 'scena-3', last.end + 10)).toBeLessThan(last.weight)
    expect(attraction(acts, 'scena-3', last.end + PROGRAMME.fall + 1)).toBe(0)
  })

  it('pe scena mare seturile târzii cântăresc mai mult decât cele de la început, după locul din ordine', () => {
    const acts = actsOfDay(store, day(10, 12)).filter((a) => a.stage_id === 'scena-1')
    expect(acts[0].weight).toBeLessThan(acts[acts.length - 1].weight)
    for (let i = 1; i < acts.length; i++) expect(acts[i].weight).toBeGreaterThan(acts[i - 1].weight)
    // la aceeași oră de seară, Yeat (01:00) adună mai mulți oameni decât Calinacho (18:00) la jumătatea setului lor
    expect(audience(day(10, 25, 30), 'scena-1')).toBeGreaterThan(audience(day(10, 18, 15), 'scena-1'))
  })

  it('ziua fără concerte pe scena mare și pe Nibiru Arena (8 iulie) le lasă aproape goale', () => {
    for (const h of [18, 21, 24, 27]) {
      expect(audience(day(8, h), 'scena-1')).toBe(0)
      expect(audience(day(8, h), 'scena-3')).toBe(0)
    }
    expect(audience(day(8, 21), 'scena-2')).toBeGreaterThan(500) // Essence are program
    // scenele fără program publicat rămân goale în toate zilele
    for (const d of [8, 9, 11]) for (const id of ['scena-4', 'scena-5', 'scena-6']) expect(audience(day(d, 23), id)).toBe(0)
  })

  it('o zi mai liniștită aduce mai puțini oameni, numai după câte seturi are programul ei', () => {
    expect(attendanceOf(store, day(8, 20))).toBeLessThan(attendanceOf(store, day(9, 20)))
    expect(attendanceOf(store, day(9, 20))).toBe(82_000)
    expect(telemetryAt(store, day(8, 23)).totals.inside).toBeLessThan(telemetryAt(store, day(9, 23)).totals.inside)
  })

  it('când un set se termină și altă scenă are unul care începe în 30 de minute, o parte din public pornește spre ea', () => {
    const acts = actsOfDay(store, day(9, 12))
    // Essence: DJ Cash se termină la 01:30; pe Nibiru, Nano începe la 01:50 (în 30 de minute)
    const end = acts.find((a) => a.name === 'DJ Cash')!.end
    const crowd = (_: string, w: number) => w * 10_000
    const mid = transits(acts, crowd, end + 8)
    expect(mid.some((m) => m.from === 'scena-2' && m.to === 'scena-3' && m.people > 0)).toBe(true)
    const toNibiru = (u: number) => transits(acts, crowd, u).filter((m) => m.from === 'scena-2' && m.to === 'scena-3')
    expect(toNibiru(end - 35)).toEqual([])
    expect(toNibiru(end + 28)).toEqual([])
  })

  it('oamenii în mers cresc încărcarea dintre scene și totalul rămâne întreg', () => {
    const acts = actsOfDay(store, day(9, 12))
    const end = acts.find((a) => a.name === 'DJ Cash')!.end
    const t = telemetryAt(store, instantOf('2026-07-09', end + 8))
    const inSectors = t.sectors.reduce((n, s) => n + s.people, 0)
    expect(inSectors).toBeLessThanOrEqual(t.totals.inside + t.sectors.length)
    expect(inSectors).toBeGreaterThan(t.totals.inside * 0.75)
  })

  it('aceleași numere pentru același moment, pe orice stocare', () => {
    expect(telemetryAt(store, day(11, 25, 30))).toEqual(telemetryAt(controlStore(), day(11, 25, 30)))
  })
})
