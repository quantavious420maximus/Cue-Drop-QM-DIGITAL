import { describe, expect, it } from 'vitest'
import { clockLabel, liveRequest, MAX_TOASTS, parseLive, pushToasts, stampLabel } from '../../src/lib/live-client'

const ev = (seq: number) => ({ seq, at: '2026-11-26T12:03:00.000Z', type: 't', title: `t${seq}`, detail: 'd', href: '/x' })

describe('clientul live', () => {
  it('cererea poartă rolul, subiectul și seq-ul', () => {
    expect(liveRequest('client', 'ABC', 5).variables).toEqual({ since: 5, role: 'client', subject: 'ABC' })
    expect(liveRequest('organizator', undefined, -1).variables.subject).toBeNull()
  })
  it('un răspuns stricat nu e o eroare, e null', () => {
    expect(parseLive(null)).toBeNull()
    expect(parseLive({ errors: [{ message: 'x' }] })).toBeNull()
    expect(parseLive({ data: { scena_live: { seq: 3, changed: true, events: [ev(3), { seq: 'x' }] } } })).toEqual({ seq: 3, changed: true, events: [ev(3)] })
  })
  it('păstrează cel mult trei notificări, fără dubluri', () => {
    const out = pushToasts([ev(1), ev(2)], [ev(2), ev(3), ev(4)])
    expect(out.map((e) => e.seq)).toEqual([2, 3, 4])
    expect(out).toHaveLength(MAX_TOASTS)
  })
  it('ora se arată pe ceasul României', () => {
    expect(clockLabel('2026-11-26T12:03:00.000Z')).toBe('14:03')
    expect(clockLabel('gunoi')).toBe('')
  })
})

describe('stampLabel: ora, cu ziua când nu e ziua de referință', () => {
  it('în aceeași zi (ora Bucureștiului) e doar ora', () => {
    expect(stampLabel('2026-11-26T12:03:00.000Z', '2026-11-26T15:00:00.000Z')).toBe('14:03')
    // 22:30 UTC is already the next day in Bucharest: the same day as 00:10 local of the 27th
    expect(stampLabel('2026-11-26T22:30:00.000Z', '2026-11-26T22:40:00.000Z')).toBe('00:30')
  })
  it('în altă zi are ziua și luna în față, ca să nu pară că e în afara ordinii', () => {
    expect(stampLabel('2026-11-03T18:40:00.000Z', '2026-11-30T12:16:00.000Z')).toBe('03.11 20:40')
    expect(stampLabel('2026-11-26T22:30:00.000Z', '2026-11-26T12:00:00.000Z')).toBe('27.11 00:30')
  })
  it('o dată stricată dă un text gol sau doar ora', () => {
    expect(stampLabel('gunoi', '2026-11-30T12:16:00.000Z')).toBe('')
    expect(stampLabel('2026-11-26T12:03:00.000Z', 'gunoi')).toBe('14:03')
  })
})
