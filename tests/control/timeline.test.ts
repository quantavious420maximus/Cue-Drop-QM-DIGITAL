import { describe, expect, it } from 'vitest'
import { ALL_SCOPE } from '../../src/domain/control/scope'
import { controlView, mergeTimeline, type TimelineItem } from '../../src/domain/control/view'
import { append, newestFirst } from '../../src/domain/journal'
import { controlStore } from './helpers'

const NOW = new Date('2026-11-30T12:00:00Z') // after the seeded history of November, like the real clock of a demo
const SKU = 'BEACHPLEASE_2027_GA'
const sold = (store: ReturnType<typeof controlStore>, order: string, when: Date) => append(store, { type: 'ticket.issued', actor: null, subject: `ticket:${order}-${Math.random()}`, data: { order, sku: SKU }, synthetic: true }, when)
const ms = (t: TimelineItem) => Date.parse(t.at)

describe('Ultimele evenimente din Event Control', () => {
  it('sunt în ordine cronologică, cele mai noi întâi, pe datele reale ale jurnalului', () => {
    const v = controlView(controlStore(), NOW, ALL_SCOPE, null)
    expect(v.timeline.length).toBeGreaterThan(3)
    for (let i = 1; i < v.timeline.length; i++) expect(ms(v.timeline[i - 1]), `linia ${i}`).toBeGreaterThanOrEqual(ms(v.timeline[i]))
  })

  it('aleg cele mai noi după momentul întâmplării, nu după ordinea în care au fost scrise în jurnal', () => {
    const s = controlStore()
    const recent = new Date(NOW.getTime() - 60_000)
    sold(s, 'SCN-RECENT', recent)
    // fifteen older lines written AFTER the recent one: the old code took the last twelve written and dropped the recent order
    for (let i = 0; i < 15; i++) sold(s, `SCN-OLD-${i}`, new Date(NOW.getTime() - (2 + i) * 86_400_000))
    const v = controlView(s, NOW, ALL_SCOPE, null)
    expect(v.timeline[0].detail).toContain('SCN-RECENT')
    expect(v.timeline.map((t) => t.detail).join(' ')).not.toContain('SCN-OLD-14')
    for (let i = 1; i < v.timeline.length; i++) expect(ms(v.timeline[i - 1])).toBeGreaterThanOrEqual(ms(v.timeline[i]))
  })

  it('o comandă cu mai multe bilete e o singură linie, cu numărul', () => {
    const s = controlStore()
    const when = new Date(NOW.getTime() - 5_000)
    for (let i = 0; i < 4; i++) sold(s, 'SCN-FOUR', when)
    sold(s, 'SCN-ONE', new Date(NOW.getTime() - 9_000))
    const v = controlView(s, NOW, ALL_SCOPE, null)
    const four = v.timeline.filter((t) => t.detail.includes('SCN-FOUR'))
    expect(four).toHaveLength(1)
    expect(four[0].count).toBe(4)
    const one = v.timeline.filter((t) => t.detail.includes('SCN-ONE'))
    expect(one).toHaveLength(1)
    expect(one[0].count).toBeUndefined()
    // the twelve places go to twelve different lines
    expect(new Set(v.timeline.map((t) => `${t.at}|${t.title}|${t.detail}`)).size).toBe(v.timeline.length)
  })

  it('două linii cu aceeași întâmplare la momente diferite rămân două', () => {
    const s = controlStore()
    sold(s, 'SCN-TWICE', new Date(NOW.getTime() - 5_000))
    sold(s, 'SCN-TWICE', new Date(NOW.getTime() - 6_000))
    const v = controlView(s, NOW, ALL_SCOPE, null)
    expect(v.timeline.filter((t) => t.detail.includes('SCN-TWICE'))).toHaveLength(2)
  })

  it('un eveniment din viitorul clipei privite nu apare', () => {
    const s = controlStore()
    sold(s, 'SCN-LATER', new Date(NOW.getTime() + 3_600_000))
    expect(controlView(s, NOW, ALL_SCOPE, null).timeline.some((t) => t.detail.includes('SCN-LATER'))).toBe(false)
  })
})

describe('mergeTimeline', () => {
  const item = (seq: number, iso: string): TimelineItem => ({ seq, at: iso, title: `t${seq}`, detail: '', work_point_ids: [], decision_id: null })

  it('amestecă jurnalul și startul seturilor după momentul real, nu după text', () => {
    // a string compare would put „…+02:00” forms wrongly; here the instants decide
    const lines = [item(10, '2026-11-26T12:00:00.000Z'), item(9, '2026-11-03T18:40:00.000Z')]
    const starts = [item(-1000, '2026-11-26T12:30:00.000Z'), item(-1010, '2026-11-26T11:59:59.000Z')]
    expect(mergeTimeline(lines, starts, 14).map((x) => x.seq)).toEqual([-1000, 10, -1010, 9])
  })

  it('la același moment, linia scrisă mai târziu stă prima, iar o linie a jurnalului stă înaintea unui start', () => {
    const same = '2026-11-26T12:00:00.000Z'
    expect(mergeTimeline([item(5, same), item(7, same)], [item(-1000, same)], 14).map((x) => x.seq)).toEqual([7, 5, -1000])
  })

  it('taie la limită', () => {
    expect(mergeTimeline([item(3, '2026-11-26T12:03:00Z'), item(2, '2026-11-26T12:02:00Z'), item(1, '2026-11-26T12:01:00Z')], [], 2).map((x) => x.seq)).toEqual([3, 2])
  })
})

describe('newestFirst', () => {
  it('ordonează după moment, apoi după seq, fără să schimbe lista dată', () => {
    const list = [
      { at: '2026-11-26T12:00:00.000Z', seq: 1 },
      { at: '2026-11-03T18:40:00.000Z', seq: 2 },
      { at: '2026-11-26T12:00:00.000Z', seq: 3 },
      { at: '2026-11-30T09:00:00.000Z', seq: 4 },
    ]
    const copy = JSON.stringify(list)
    expect(newestFirst(list).map((e) => e.seq)).toEqual([4, 3, 1, 2])
    expect(JSON.stringify(list)).toBe(copy)
  })
})
