import { createHash } from 'node:crypto'
import { hash, unit } from '../control/curves'
import { controlClock, controlState } from '../control/state'
import { groundOf, simulatedTrace } from '../control/telemetry'
import type { Telemetry } from '../control/types'
import { productsOf } from '../financiar/stock-profile'
import { populationAt } from '../locatie/population'
import type { Store } from '../store'
import { onDuty } from '../structura/duty'
import { openingMs } from './feed'
import { basketOf, paymentsPerMinute } from '../bani/rate'
import type { IngestEvent } from './events'

const MIN = 60_000

/** The demo producer's id: the one name allowed to send weighted events (`n` above 1). */
export const EMITTER_ID = 'demo-emitter'
/** The most one tick sends, and the most simulated time one tick covers (a catch-up from the opening takes a few ticks). */
export const MAX_EVENTS_PER_TICK = 2000
export const MAX_SPAN_MIN = 120
/** Only the last minutes of payments, stock moves and pings are sent: the screen reads nothing older, and the day's totals come from the gates and the stock. */
const RECENT_MIN = 6
const PAYMENT_MIN = 10
const PING_MIN = 5

export interface EmitResult {
  events: IngestEvent[]
  /** Everything up to this instant (ms) is in `events` or was nothing. The next tick starts here. */
  coveredUntilMs: number
  /** More simulated time is waiting (the window was longer than one tick covers). */
  more: boolean
  /** The simulation has people inside at `now`: a running emitter that sends nothing then is stalled. */
  active: boolean
}

/**
 * Where a new epoch of the demo starts: the opening of the simulated day on the screen's clock, but never later than `now` (before the opening, or
 * after the day ended, the opening is still ahead and there is nothing to send yet) and never more than 23 hours back (the endpoint takes nothing older than a day).
 */
export function startCursor(store: Store, now: Date): number {
  return Math.min(now.getTime(), Math.max(openingMs(store, now), now.getTime() - 23 * 3_600_000))
}

export interface EmitOptions {
  /** The demo epoch every event carries (and its ids depend on). */
  epoch?: number
  seed?: number
  cap?: number
  maxSpanMin?: number
}

/** The cumulative value of a series sampled at instants, read at any instant by straight lines between the samples. */
class Curve {
  constructor(private readonly t: number[], private readonly v: number[]) {}
  at(ms: number): number {
    const n = this.t.length
    if (n === 0) return 0
    if (ms <= this.t[0]) return this.v[0]
    if (ms >= this.t[n - 1]) return this.v[n - 1]
    let lo = 0
    let hi = n - 1
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (this.t[mid] <= ms) lo = mid
      else hi = mid
    }
    const f = (ms - this.t[lo]) / (this.t[hi] - this.t[lo])
    return this.v[lo] + (this.v[hi] - this.v[lo]) * f
  }
}

const hex = (text: string): string => createHash('sha256').update(text).digest('hex')

/** The slices of [from, to]: cut at every whole minute, so each lies in one minute of the aggregates. Coarser when there would be more than `max`. */
function slicesOf(from: number, to: number, max: number): [number, number][] {
  const out: [number, number][] = []
  const total = Math.ceil((to - from) / MIN) + 1
  const step = Math.max(1, Math.ceil(total / Math.max(1, max))) * MIN
  let a = from
  while (a < to) {
    const next = Math.min(to, (Math.floor(a / step) + 1) * step)
    out.push([a, next])
    a = next
  }
  return out
}

/**
 * The simulation, turned into the events a real installation would send for the time since `fromMs`: individual gate scans, payments, stock
 * moves, location pings (only the consenting share, which is what the simulated population already is) and staff check-ins. Deterministic: the
 * same store, the same instants and the same seed give the same events with the same ids, so a tick sent twice is a no-op at the sink.
 *
 * Sampling: an event may carry `n` above 1 (a weight, allowed only to this producer). The counts of the gates and of the stock are exact (the
 * difference of the simulation's running totals, rounded at the two ends of each slice); payments and pings are rates, rounded at random with a
 * seed, so they are right on average. A catch-up from the opening sends the gates over the whole stretch, the stock as one move per product, and
 * the other kinds only for the last minutes. A window that would need more than `cap` events is cut in half until it fits. If a tick would still carry more than `cap` events, events of the same kind and place are merged
 * (weights and units add up), so the counts do not change.
 */
export function generateWindow(store: Store, now: Date, fromMs: number, options: EmitOptions = {}): EmitResult {
  const cap = options.cap ?? MAX_EVENTS_PER_TICK
  // a window that would need more than `cap` events is cut in half until it fits (down to ten minutes): the gates keep their one-minute slices,
  // so the rate a screen reads from the last minutes stays true; merging events is the last resort, not the way
  let span = options.maxSpanMin ?? MAX_SPAN_MIN
  const trace = simulatedTrace(store, now, 24 * 60)
  for (;;) {
    const r = windowOf(store, now, fromMs, span, options, trace, cap)
    if (r.raw <= cap || span <= 10) return { events: mergeToCap(r.events, cap), coveredUntilMs: r.coveredUntilMs, more: r.more, active: r.active }
    span = Math.max(10, Math.floor(span / 2))
  }
}

function windowOf(store: Store, now: Date, fromMs: number, spanMin: number, options: EmitOptions, trace: Telemetry[], cap: number): EmitResult & { raw: number } {
  const active = trace[trace.length - 1].totals.entered > 0
  const seed = options.seed ?? controlState(store).seed
  const nowMs = now.getTime()
  const toMs = Math.min(nowMs, fromMs + spanMin * MIN)
  const more = toMs < nowMs
  if (toMs <= fromMs) return { events: [], coveredUntilMs: Math.max(fromMs, toMs), more: false, raw: 0, active }
  const last: Telemetry = trace[trace.length - 1]
  const times = trace.map((s) => Date.parse(s.at))
  const events: IngestEvent[] = []
  const id = (kind: string, ref: string, extra: string, at: number): string => `d${hash(`${seed}|${options.epoch ?? 0}|${ref}|${extra}`).toString(36)}.${kind}.${at.toString(36)}`
  // a slice (a, b] is stamped one millisecond before b, so an event for the minute that ends at b is in that minute and not in the next one
  const stamp = (b: number): string => new Date(b - 1).toISOString()
  const rr = (x: number, key: string): number => Math.floor(x) + (unit(key, seed) < x - Math.floor(x) ? 1 : 0)
  const gateSlices = slicesOf(fromMs, toMs, Math.floor(cap / 2 / Math.max(1, last.gates.length * 2)))

  // gates: the running totals of the simulation, cut into slices
  last.gates.forEach((gate, gi) => {
    const entered = new Curve(times, trace.map((s) => s.gates[gi]?.entered_total ?? 0))
    const left = new Curve(times, trace.map((s) => (s.totals.entered > 0 ? s.totals.left * ((s.gates[gi]?.entered_total ?? 0) / s.totals.entered) : 0)))
    for (const [a, b] of gateSlices) {
      for (const [dir, curve] of [['in', entered], ['out', left]] as const) {
        const n = Math.round(curve.at(b)) - Math.round(curve.at(a))
        if (n <= 0) continue
        events.push({ id: id('g', gate.id, dir, b), source: EMITTER_ID, ts: stamp(b), kind: 'gate_scan', gate: gate.id, dir, lane: 1 + Math.floor(unit(`${gate.id}:${b}`, seed) * 4), wristband: hex(`${seed}|${gate.id}|${dir}|${b}`), n })
      }
    }
  })

  // stock: one move per product for the older stretch, minute slices for the last minutes
  // a stretch that ended long ago is catch-up: the gates and the stock totals are sent, the kinds a screen only reads for the last minutes are not
  const historic = toMs < nowMs - PAYMENT_MIN * MIN
  const recentFrom = historic ? toMs : Math.max(fromMs, toMs - RECENT_MIN * MIN)
  const stockPlaces = [...last.bars, ...last.stands]
  const catalogue = new Map(stockPlaces.map((p) => [p.id, p.lines.map((l) => l.sku)]))
  stockPlaces.forEach((place) => {
    const kind = last.bars.some((b) => b.id === place.id) ? 'bar' : 'stand'
    ;(catalogue.get(place.id) ?? []).forEach((sku, k) => {
      const cap_ = productsOf(place.id, kind, controlState(store).seed).find((p) => p.sku === sku)?.capacity ?? 1
      const level = new Curve(times, trace.map((s) => (kind === 'bar' ? s.bars : s.stands).find((x) => x.id === place.id)?.lines[k]?.level ?? 0))
      const units = (ms: number): number => Math.round(level.at(ms) * cap_)
      const stretches: [number, number][] = [...(recentFrom > fromMs ? ([[fromMs, recentFrom]] as [number, number][]) : []), ...slicesOf(recentFrom, toMs, 30)]
      for (const [a, b] of stretches) {
        const delta = units(b) - units(a)
        if (delta !== 0) events.push({ id: id('s', `${place.id}.${sku}`, 'm', b), source: EMITTER_ID, ts: stamp(b), kind: 'stock_move', place: place.id, product: sku, delta })
      }
    })
  })

  // payments: a rate per place, from the people the simulation puts around it and the queue it works out; the live queue rule reads it back
  const g = groundOf(store, controlState(store).seed)
  const payFrom = Math.max(fromMs, toMs - PAYMENT_MIN * MIN)
  const paySlices = historic ? [] : slicesOf(payFrom, toMs, 12)
  const placesAll = [...g.bars.map((p, j) => ({ p, j, kind: 'bar' as const })), ...g.stands.map((p, j) => ({ p, j, kind: 'stand' as const }))]
  for (const { p, j, kind } of placesAll) {
    const perMinute = paymentsPerMinute(g, last, kind, j)
    const basket = basketOf(p.id, seed)
    for (const [a, b] of paySlices) {
      const n = rr((perMinute * (b - a)) / MIN, `pay|${p.id}|${b}`)
      if (n > 0) events.push({ id: id('p', p.id, 'pay', b), source: EMITTER_ID, ts: stamp(b), kind: 'payment', place: p.id, amount: basket, items: 1 + Math.floor(unit(`${p.id}:${b}`, seed) * 3), wristband: hex(`${seed}|${p.id}|${b}`), n })
    }
  }

  // staff: the posts on duty check in once a quarter of an hour, at the minute their id picks (only the last half hour of a window is sent)
  const ctl = controlClock(store, now)
  for (const post of historic ? [] : onDuty(store, ctl)) {
    for (let minute = Math.ceil(Math.max(fromMs, toMs - 30 * MIN) / MIN) * MIN; minute <= toMs; minute += MIN) {
      if (Math.floor(minute / MIN) % 15 !== hash(post.id, seed) % 15) continue
      events.push({ id: id('c', post.id, 'in', minute), source: EMITTER_ID, ts: new Date(minute).toISOString(), kind: 'staff_checkin', post: post.id, place: post.work_point_id })
    }
  }

  // pings: the people of the simulated population who have the location on, per cell, one ping a minute each. A screen reads the mean of the last
  // five minutes, so these come in slices of as many minutes as the rest of the budget allows (one slice of five minutes after a catch-up)
  const pop = populationAt(store, now, last)
  const pingFrom = historic ? toMs : Math.max(fromMs, toMs - PING_MIN * MIN)
  const room = Math.max(1, Math.floor((cap - events.length) / Math.max(1, pop.raw.length)))
  for (const [a, b] of slicesOf(pingFrom, toMs, Math.min(12, room))) {
    for (const c of pop.raw) {
      const n = rr((c.n * (b - a)) / MIN, `ping|${c.x}|${c.z}|${b}`)
      if (n > 0) events.push({ id: id('l', `c${c.x}.${c.z}`, 'ping', b), source: EMITTER_ID, ts: stamp(b), kind: 'location_ping', cell: `c:${Math.floor(c.x / 4)}:${Math.floor(c.z / 4)}`, consent: hex(`${seed}|${c.x}|${c.z}|${b}`), n })
    }
  }

  return { events: options.epoch ? events.map((e) => ({ ...e, epoch: options.epoch })) : events, coveredUntilMs: toMs, more, raw: events.length, active }
}

/**
 * Brings a tick under `cap` without changing a count: events of one kind about one place (and one direction) merge into one, with the weights
 * and the stock units added and the latest time kept. Anything still over the cap after that is cut from the least important kind.
 */
export function mergeToCap(events: IngestEvent[], cap: number): IngestEvent[] {
  if (events.length <= cap) return events
  const merged = new Map<string, IngestEvent>()
  const keyOf = (e: IngestEvent): string => {
    switch (e.kind) {
      case 'gate_scan':
        return `g|${e.gate}|${e.dir}`
      case 'payment':
        return `p|${e.place}|${e.amount}`
      case 'stock_move':
        return `s|${e.place}|${e.product}`
      case 'location_ping':
        return `l|${e.cell}`
      case 'staff_checkin':
        return `c|${e.post}`
      case 'staff_gate':
        return `a|${e.gate}|${e.dir}`
    }
  }
  for (const e of events) {
    const k = keyOf(e)
    const have = merged.get(k)
    if (!have) {
      merged.set(k, e)
      continue
    }
    if (have.kind === 'stock_move' && e.kind === 'stock_move') merged.set(k, { ...e, delta: have.delta + e.delta })
    else if (have.kind === 'staff_checkin') continue
    else merged.set(k, { ...e, n: (have.n ?? 1) + (e.n ?? 1) } as IngestEvent)
  }
  const order: Record<IngestEvent['kind'], number> = { gate_scan: 0, stock_move: 1, payment: 2, location_ping: 3, staff_checkin: 4, staff_gate: 5 }
  return [...merged.values()].filter((e) => !(e.kind === 'stock_move' && e.delta === 0)).sort((a, b) => order[a.kind] - order[b.kind]).slice(0, cap)
}
