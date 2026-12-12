import { describe, expect, it } from 'vitest'
import { toScene } from '../../src/components/harta3d/adapter'
import { planDots } from '../../src/components/harta3d/crowd/dots'
import { crowdInputOf, graphOf } from '../../src/components/harta3d/crowd/input'
import { planCrowd } from '../../src/components/harta3d/crowd/plan'
import { AUTO_START, createGovernor, createStallWatch, LADDER, profileOf } from '../../src/components/harta3d/crowd/quality'
import { ALL_SCOPE } from '../../src/domain/control/scope'
import { controlView } from '../../src/domain/control/view'
import { decorOf } from '../../src/domain/structura/layouts'
import { mapData } from '../../src/domain/structura/map-data'
import { at, controlStore } from '../control/helpers'

describe('quality', () => {
  it('keeps Retina detail while reducing crowd load before resolution', () => {
    expect(profileOf('auto', AUTO_START).dpr).toEqual([1.25, 2])
    expect(profileOf('auto', AUTO_START + 1).dpr[1]).toBe(2)
    expect(profileOf('auto', LADDER.length - 2).dpr[1]).toBeGreaterThanOrEqual(1.5)
    expect(profileOf('high', 4).dpr).toEqual([1.5, 2])
    expect(profileOf('eco', 0).dpr).toEqual([1, 1])
    expect(profileOf('auto', LADDER.length - 1).dpr).toEqual([1, 1])
  })
  it('starts Auto at 20 000 figures, High at 25 000 and Eco at 5 000', () => {
    expect(profileOf('auto', AUTO_START).cap).toBe(20_000)
    expect(profileOf('high', 3).cap).toBe(25_000)
    expect(profileOf('eco', 0).cap).toBe(5_000)
    expect(LADDER[LADDER.length - 1].cap).toBe(5_000)
  })
  it('says the frame is slow only after 20 ms for two seconds, and not for one slow frame or a hidden tab', () => {
    const g = createGovernor(20, 2000)
    let now = 0
    for (let i = 0; i < 100; i++) expect(g.push(12, (now += 12))).toBe(false)
    expect(g.push(300, (now += 300))).toBe(false)
    expect(g.push(5000, (now += 5000))).toBe(false)
    let fired = false
    for (let i = 0; i < 200; i++) if (g.push(28, (now += 28))) fired = true
    expect(fired).toBe(true)
  })
  it('says once that the renderer cannot cope after four frames in a row over 300 ms, the ones over a second included, and never for one long frame', () => {
    const w = createStallWatch()
    // a laptop with a graphics chip: short frames, with one long one now and then (a hidden tab, a rebuild of the crowd)
    for (const dt of [16, 16, 5000, 16, 900, 16, 16, 400, 400, 400, 16]) expect(w.push(dt)).toBe(false)
    // software drawing with the hard evening on the map: every frame takes more than a second, which the governor counts for nothing
    const g = createGovernor(20, 2000)
    let now = 0
    const said: boolean[] = []
    for (let i = 0; i < 8; i++) {
      expect(g.push(1400, (now += 1400))).toBe(false)
      said.push(w.push(1400))
    }
    expect(said).toEqual([false, false, false, true, false, false, false, false])
    // a good stretch ends the run: the next one is said again
    expect(w.push(16)).toBe(false)
    expect([350, 350, 350, 350].map((dt) => w.push(dt))).toEqual([false, false, false, true])
  })
})

describe('the flat map draws the same crowd', () => {
  const store = controlStore()
  const data = mapData(store, at(23, 30))
  const decor = decorOf(data.layout)
  it('gives a bounded set of dots inside the layout square, heavier where the plan has more figures', () => {
    const view = controlView(store, at(23, 30), ALL_SCOPE, null)
    const plan = planCrowd(crowdInputOf(view, toScene(data), decor, graphOf(decor), 3000))
    const dots = planDots(plan, 1200)
    expect(dots.length).toBeGreaterThan(300)
    expect(dots.length).toBeLessThanOrEqual(1300)
    const carried = dots.reduce((n, d) => n + d.w, 0)
    expect(Math.abs(carried - plan.figures) / plan.figures).toBeLessThan(0.15)
    for (const d of dots) expect(d.x > -60 && d.x < 160 && d.z > -60 && d.z < 160).toBe(true)
  })
})
