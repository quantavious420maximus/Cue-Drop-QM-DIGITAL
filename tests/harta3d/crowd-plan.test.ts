import { describe, expect, it } from 'vitest'
import { toScene } from '../../src/components/harta3d/adapter'
import { apportion, energyOf, perFigureFor, planCrowd, transitEdges } from '../../src/components/harta3d/crowd/plan'
import { crowdInputOf, graphOf } from '../../src/components/harta3d/crowd/input'
import { densityAt, MODE_PINGPONG, MODE_STATIC, packPlan, ROUTE_K } from '../../src/components/harta3d/crowd/pack'
import { slotOf } from '../../src/components/harta3d/crowd/slots'
import type { CrowdInput, PoolTask } from '../../src/components/harta3d/crowd/types'
import { hashText as hash } from '../../src/components/harta3d/coords'
import { ALL_SCOPE } from '../../src/domain/control/scope'
import { controlView } from '../../src/domain/control/view'
import { mapData } from '../../src/domain/structura/map-data'
import { decorOf } from '../../src/domain/structura/layouts'
import { at, controlStore } from '../control/helpers'

const store = controlStore()
const data = mapData(store, at(23, 30))
const model = toScene(data)
const decor = decorOf(data.layout)
const graph = graphOf(decor)

/** The day of the tests is Thursday 9 July; `h` may pass 24 for the small hours. */
const inputAt = (h: number, m = 0, day = 9, cap = 20_000, plusMs = 0): CrowdInput => crowdInputOf(controlView(store, new Date(at(h, m, day).getTime() + plusMs), ALL_SCOPE, null), model, decor, graph, cap)

describe('perFigureFor and apportion', () => {
  it('picks the smallest nice step that keeps the people within the figures', () => {
    expect(perFigureFor(900, 20_000)).toBe(1)
    expect(perFigureFor(68_000, 20_000)).toBe(4)
    expect(perFigureFor(82_000, 20_000)).toBe(5)
    expect(perFigureFor(82_000, 5_000)).toBe(20)
  })
  it('splits a total into whole numbers that add up to it', () => {
    const parts = apportion([10.2, 33.3, 5.5, 51], 100)
    expect(parts.reduce((a, b) => a + b, 0)).toBe(100)
    expect(parts[3]).toBeGreaterThanOrEqual(50)
    expect(apportion([0, 0], 5)).toEqual([0, 0])
  })
})

describe('the plan', () => {
  it('is the same for the same instant (determinism)', () => {
    const a = planCrowd(inputAt(23, 30))
    const b = planCrowd(inputAt(23, 30))
    expect(JSON.stringify(a)).toBe(JSON.stringify(b))
  })

  it('conserves people: what is counted inside is the telemetry inside, within a figure per task', () => {
    for (const [h, m] of [[17, 0], [20, 30], [23, 30], [25, 20], [29, 40]] as const) {
      const plan = planCrowd(inputAt(h, m))
      const input = inputAt(h, m)
      const slack = plan.perFigure * plan.tasks.length * 0.5 + input.inside * 0.01
      expect(Math.abs(plan.accounting.insideCounted - input.inside), `${h}:${m}`).toBeLessThanOrEqual(slack)
      expect(plan.figures).toBeLessThanOrEqual(20_000)
      // the figures of the tasks add up to the figures of the plan
      expect(plan.tasks.reduce((n, t) => n + t.figures, 0)).toBe(plan.figures)
    }
  })

  it('stands the crowd in front of the stage that has the act, in proportion to the telemetry', () => {
    const input = inputAt(23, 30)
    const plan = planCrowd(input)
    const pools = plan.tasks.filter((t): t is PoolTask => t.type === 'pool' && t.flavour === 'stage')
    for (const s of input.stages.filter((x) => x.audience > 200)) {
      const pool = pools.find((p) => p.id === `stage:${s.id}`)
      expect(pool, s.id).toBeDefined()
      expect(Math.abs((pool?.figures ?? 0) * plan.perFigure - s.audience)).toBeLessThanOrEqual(plan.perFigure * 2)
      expect(pool?.sway).toBe(1)
    }
    expect(plan.accounting.stage).toBe(input.stages.reduce((n, s) => n + Math.round(s.audience), 0))
  })

  it('makes the gate queues follow the telemetry, and the lanes follow the per-minute rate', () => {
    const input = inputAt(17, 20, 11)
    expect(input.gates.some((g) => g.queue > 0)).toBe(true)
    const plan = planCrowd(input)
    for (const g of input.gates) {
      const q = plan.tasks.find((t) => t.id === `queue:${g.id}`)
      if (g.queue > 0) {
        expect(q).toBeDefined()
        expect(Math.abs((q?.figures ?? 0) * plan.perFigure - g.queue)).toBeLessThanOrEqual(plan.perFigure * 1.5)
        expect(q?.outside).toBe(true)
      } else expect(q).toBeUndefined()
      const lane = plan.tasks.find((t) => t.id === `gate:${g.id}`)
      if (g.per_minute > 0) expect(lane?.people).toBeGreaterThanOrEqual(g.per_minute * 0.5 - 1e-9)
    }
    // the queue counts for people who are not inside yet: they are not part of the inside number
    expect(plan.accounting.gateQueue).toBe(input.gates.reduce((n, g) => n + g.queue, 0))
  })

  it('has arrivals only while people are coming in, and departures only while they leave', () => {
    const arriving = planCrowd(inputAt(17, 20, 11))
    expect(arriving.accounting.arrival).toBeGreaterThan(0)
    expect(arriving.accounting.arrival).toBeGreaterThan(arriving.accounting.departure * 5)
    expect(arriving.accounting.exit).toBe(0)
    const noon = planCrowd(inputAt(26, 30))
    expect(noon.accounting.arrival).toBe(0)
    expect(noon.accounting.departure).toBe(0)
    const late = planCrowd(inputAt(29, 40))
    expect(late.accounting.departure).toBeGreaterThan(0)
    expect(late.accounting.exit).toBeGreaterThan(0)
    expect(late.accounting.arrival).toBe(0)
  })

  it('shows nothing inside while the ground is closed', () => {
    const quiet = planCrowd(inputAt(8, 0, 8))
    expect(quiet.accounting.insideCounted).toBe(0)
    expect(quiet.figures).toBeLessThan(400)
  })

  it('draws nobody when no numbers have arrived (a live source with no events): the festival is empty, with no campers either', () => {
    const base = inputAt(20, 30, 11)
    const empty: CrowdInput = { ...base, inside: 0, flow: { entered_per_minute: 0, left_per_minute: 0 }, gates: base.gates.map((g) => ({ ...g, queue: 0, per_minute: 0, entered_total: 0 })), sectors: base.sectors.map((s) => ({ ...s, people: 0 })), stages: base.stages.map((s) => ({ ...s, audience: 0 })), stock: base.stock.map((s) => ({ ...s, queue: 0 })) }
    const plan = planCrowd(empty)
    expect(plan.figures).toBe(0)
    expect(plan.tasks.every((t) => t.figures === 0)).toBe(true)
  })

  it('chooses one step for the whole ground, and uses it for every task', () => {
    const plan = planCrowd(inputAt(23, 30))
    expect(plan.perFigure).toBeGreaterThanOrEqual(3)
    const people = plan.tasks.reduce((n, t) => n + t.people, 0)
    expect(Math.abs(plan.figures * plan.perFigure - people)).toBeLessThanOrEqual(plan.perFigure)
  })
})

describe('a set ending', () => {
  const spans = { 'scena-1': [{ start_min: 1320, end_min: 1380 }], 'scena-3': [{ start_min: 1395, end_min: 1455 }] }
  it('moves load onto the edge between the stage that ended and the one that starts', () => {
    expect(transitEdges(spans, 1370)).toEqual([])
    const during = transitEdges(spans, 1386)
    expect(during).toHaveLength(1)
    expect(during[0]).toMatchObject({ from: 'scena-1', to: 'scena-3' })
    expect(during[0].weight).toBeGreaterThan(0)
    expect(transitEdges(spans, 1420)).toEqual([])
  })
  it('puts a transit task with people on the route between the two stages in the plan', () => {
    const base = inputAt(23, 0)
    const input: CrowdInput = { ...base, minute: 1386, acts: spans, stages: base.stages.map((s) => (s.id === 'scena-1' ? { ...s, audience: 9000 } : s.id === 'scena-3' ? { ...s, audience: 4000 } : s)) }
    const plan = planCrowd(input)
    const t = plan.tasks.find((x) => x.type === 'walk' && x.flavour === 'transit')
    expect(t).toBeDefined()
    if (t?.type === 'walk') {
      expect(t.edge).toEqual(['scena-1', 'scena-3'])
      expect(t.people).toBeGreaterThan(300)
      expect(t.route.length).toBeGreaterThanOrEqual(2)
    }
    const before = planCrowd({ ...input, minute: 1370 })
    expect(before.tasks.some((x) => x.type === 'walk' && x.flavour === 'transit')).toBe(false)
  })
  it('knows when an act is on and when it just ended', () => {
    expect(energyOf(spans['scena-1'], 1350)).toEqual({ on: 1, just_ended: null })
    expect(energyOf(spans['scena-1'], 1390).just_ended).toBe(1380)
    expect(energyOf(spans['scena-1'], 1500).just_ended).toBeNull()
  })
})

describe('packing for the GPU', () => {
  const plan = planCrowd(inputAt(23, 30))
  const a = packPlan(plan, null, 0, false)
  it('gives every figure a mode, a place or a route, and a colour', () => {
    expect(a.figures).toBe(plan.figures)
    expect(a.mode.length).toBe(a.figures * 4)
    expect(a.routes.length).toBe(ROUTE_K * a.rows * 4)
    let statics = 0
    let walkers = 0
    for (let i = 0; i < a.figures; i++) {
      const mode = a.mode[i * 4]
      if (mode === MODE_STATIC) {
        statics++
        expect(Number.isFinite(a.place[i * 4]) && Number.isFinite(a.place[i * 4 + 1])).toBe(true)
      } else {
        walkers++
        expect(a.mode[i * 4 + 1]).toBeLessThan(a.rows)
        expect(a.walk[i * 4]).toBeGreaterThan(0)
      }
    }
    expect(statics + walkers).toBe(a.figures)
    expect(statics).toBeGreaterThan(0)
    expect(walkers).toBeGreaterThan(0)
    expect(plan.tasks.filter((t) => t.type === 'walk' && t.pingpong).length).toBeGreaterThan(0)
    expect(Array.from(a.mode.filter((_, i) => i % 4 === 0)).includes(MODE_PINGPONG)).toBe(true)
  })
  it('is the same for the same plan (the seeded phase is the only freedom)', () => {
    const b = packPlan(planCrowd(inputAt(23, 30)), null, 0, false)
    expect(Buffer.from(b.place.buffer).equals(Buffer.from(a.place.buffer))).toBe(true)
    expect(Buffer.from(b.mode.buffer).equals(Buffer.from(a.mode.buffer))).toBe(true)
  })
  it('keeps nearly every figure where it was when the telemetry moves by one poll (three seconds)', () => {
    const next = packPlan(planCrowd(inputAt(23, 30, 9, 20_000, 3000)), a, 3, false)
    let moved = 0
    const n = Math.min(a.figures, next.figures)
    for (let i = 0; i < n; i++) if (a.task[i] !== next.task[i]) moved++
    expect(moved / n).toBeLessThan(0.02)
  })
  it('draws the people it plans: the figures of the buffers match the plan within a few figures per kind', () => {
    const count = new Map<number, number>()
    for (let i = 0; i < a.figures; i++) count.set(a.task[i], (count.get(a.task[i]) ?? 0) + 1)
    const insideFigures = plan.tasks.filter((t) => !t.outside).reduce((n, t) => n + (count.get(hash(t.id)) ?? 0), 0)
    const drawnInside = insideFigures * plan.perFigure
    const input = inputAt(23, 30)
    expect(Math.abs(drawnInside - input.inside) / input.inside).toBeLessThan(0.04)
    for (const t of plan.tasks.filter((x) => x.figures >= 40)) expect(Math.abs((count.get(hash(t.id)) ?? 0) - t.figures)).toBeLessThanOrEqual(Math.max(10, t.figures * 0.15))
  })
  it('slows walkers in front of a packed stage', () => {
    const stage = plan.tasks.find((t): t is PoolTask => t.type === 'pool' && t.flavour === 'stage')!
    const inFront = densityAt([stage], stage.x + stage.fx * 2, stage.z + stage.fz * 2)
    const away = densityAt([stage], stage.x - stage.fx * 30, stage.z - stage.fz * 30)
    expect(inFront).toBeGreaterThan(4)
    expect(away).toBe(0)
  })
  it('places a crowd in the half-plane in front of its barrier, packed towards it', () => {
    const stage = plan.tasks.find((t): t is PoolTask => t.type === 'pool' && t.flavour === 'stage')!
    let near = 0
    let far = 0
    for (let i = 0; i < 2000; i++) {
      const s = slotOf(stage, i)
      const d = (s.x - stage.x) * stage.fx + (s.z - stage.z) * stage.fz
      expect(d).toBeGreaterThanOrEqual(-1e-6)
      if (d < stage.depth / 2) near++
      else far++
    }
    expect(near).toBeGreaterThan(far)
  })
})
