import type { DayFrames } from '../../domain/control/day'
import type { ControlView } from '../../domain/control/view'

/** The numbers of the day at one instant, interpolated between the two frames around it. */
export interface FrameValues {
  entered: number
  left: number
  inside: number
  fill: number[]
  people: number[]
  queue: number[]
  per_minute: number[]
  audience: number[]
}

const lerp = (a: number, b: number, k: number): number => a + (b - a) * k
const lerpAll = (a: number[], b: number[], k: number): number[] => a.map((x, i) => lerp(x, b[i] ?? x, k))

/**
 * The day's numbers at `ms`: the frames are a few minutes apart, so the value in between is a straight line between the two around it.
 * It is what lets the map and the numbers follow a finger without asking the server for anything.
 */
export function frameAt(f: DayFrames, ms: number): FrameValues | null {
  const n = f.t.length
  if (n === 0) return null
  const at = (i: number): FrameValues => ({ entered: f.entered[i], left: f.left[i], inside: f.inside[i], fill: f.fill[i], people: f.people[i], queue: f.queue[i], per_minute: f.per_minute[i], audience: f.audience[i] })
  if (ms <= f.t[0]) return at(0)
  if (ms >= f.t[n - 1]) return at(n - 1)
  let lo = 0
  let hi = n - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (f.t[mid] <= ms) lo = mid
    else hi = mid
  }
  const k = (ms - f.t[lo]) / (f.t[hi] - f.t[lo])
  const a = at(lo)
  const b = at(hi)
  return { entered: lerp(a.entered, b.entered, k), left: lerp(a.left, b.left, k), inside: lerp(a.inside, b.inside, k), fill: lerpAll(a.fill, b.fill, k), people: lerpAll(a.people, b.people, k), queue: lerpAll(a.queue, b.queue, k), per_minute: lerpAll(a.per_minute, b.per_minute, k), audience: lerpAll(a.audience, b.audience, k) }
}

const num = (n: number): string => String(Math.round(n))

/** The view with the numbers of the frame put over it: what the map and the top bar draw while the cursor moves. Everything else is the last full view. */
export function applyFrame(view: ControlView, f: DayFrames, v: FrameValues, nameOf: (id: string) => string): ControlView {
  const sector = new Map(f.sector_ids.map((id, i) => [id, i]))
  const gate = new Map(f.gate_ids.map((id, i) => [id, i]))
  const stage = new Map(f.stage_ids.map((id, i) => [id, i]))
  const sectors = view.sectors.map((s) => {
    const i = sector.get(s.id)
    return i === undefined ? s : { ...s, fill: v.fill[i], people: Math.round(v.people[i]) }
  })
  const gates = view.gates.map((g) => {
    const i = gate.get(g.id)
    return i === undefined ? g : { ...g, queue: Math.round(v.queue[i]), per_minute: Math.round(v.per_minute[i]) }
  })
  const stages = view.stages.map((s) => {
    const i = stage.get(s.id)
    return i === undefined ? s : { ...s, audience: Math.round(v.audience[i]) }
  })
  const top = [...sectors].sort((a, b) => b.fill - a.fill)[0]
  const c = view.counters
  const third = c.third.label === 'Cea mai aglomerată zonă' && top ? { ...c.third, value: `${Math.round(top.fill * 100)}%`, detail: nameOf(top.id) } : c.third
  return {
    ...view,
    totals: { entered: Math.round(v.entered), left: Math.round(v.left), inside: Math.round(v.inside) },
    sectors,
    gates,
    stages,
    counters: { ...c, entered: { ...c.entered, value: num(v.entered), detail: `de la deschidere` }, inside: { ...c.inside, value: num(v.inside), detail: `${num(v.left)} au plecat` }, third },
  }
}
