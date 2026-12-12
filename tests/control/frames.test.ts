import { describe, expect, it } from 'vitest'
import { frameAt, applyFrame } from '../../src/components/control/frames'
import { dayFrames } from '../../src/domain/control/day'
import { ALL_SCOPE } from '../../src/domain/control/scope'
import { controlView } from '../../src/domain/control/view'
import { at, controlStore } from './helpers'

const store = controlStore()
const NOW = at(19, 30)
const frames = dayFrames(store, NOW, ALL_SCOPE)

describe('cadrele zilei în browser', () => {
  it('în punctul unui cadru dau exact cadrul; între două, linia dreaptă', () => {
    const i = 40
    const exact = frameAt(frames, frames.t[i])!
    expect(exact.inside).toBe(frames.inside[i])
    const mid = frameAt(frames, (frames.t[i] + frames.t[i + 1]) / 2)!
    expect(mid.inside).toBeCloseTo((frames.inside[i] + frames.inside[i + 1]) / 2, 5)
    expect(mid.fill[0]).toBeCloseTo((frames.fill[i][0] + frames.fill[i + 1][0]) / 2, 5)
  })

  it('în afara zilei dau primul sau ultimul cadru, fără să cadă', () => {
    expect(frameAt(frames, frames.t[0] - 1e9)?.inside).toBe(frames.inside[0])
    expect(frameAt(frames, frames.t[frames.t.length - 1] + 1e9)?.inside).toBe(frames.inside[frames.t.length - 1])
    expect(frameAt({ ...frames, t: [] }, 0)).toBeNull()
  })

  it('peste vederea completă pun cifrele cadrului: contoarele, sectoarele, porțile', () => {
    const view = controlView(store, NOW, ALL_SCOPE, null)
    const k = 90
    const v = frameAt(frames, frames.t[k])!
    const out = applyFrame(view, frames, v, (id) => id)
    expect(out.totals.inside).toBe(frames.inside[k])
    expect(out.counters.inside.value).toBe(String(frames.inside[k]))
    expect(out.sectors.map((s) => s.fill)).toEqual(frames.fill[k])
    expect(out.gates.map((g) => g.queue)).toEqual(frames.queue[k])
    // the rest of the view is the one it was given
    expect(out.issues).toBe(view.issues)
    expect(out.programme).toBe(view.programme)
  })

  it('cadrul unui post are doar locurile lui, iar ce nu e în cadru rămâne neatins', () => {
    const view = controlView(store, NOW, ALL_SCOPE, null)
    const narrow = { ...frames, sector_ids: frames.sector_ids.slice(0, 1), fill: frames.fill.map((r) => r.slice(0, 1)), people: frames.people.map((r) => r.slice(0, 1)) }
    const out = applyFrame(view, narrow, frameAt(narrow, narrow.t[100])!, (id) => id)
    expect(out.sectors[0].fill).toBe(narrow.fill[100][0])
    expect(out.sectors[1]).toBe(view.sectors[1])
  })
})
