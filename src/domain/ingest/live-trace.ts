import { aggregateLevel, productsOf, startLevel } from '../financiar/stock-profile'
import { clamp, clamp01, unit } from '../control/curves'
import { gateCapacityFactor } from '../control/effects'
import { pointsOfKind } from '../control/ground'
import { festivalMinute } from '../control/programme'
import { controlClock, controlState } from '../control/state'
import { actsOfDay, attraction, distribute, GATE_PER_MINUTE, groundOf, PROGRAMME, SECTOR_SHARE, SERVICE, STEP, TRACE_MINUTES, DAY, type Ground } from '../control/telemetry'
import type { DataInfo, GateTelemetry, SanitaryStatus, SectorTelemetry, StageTelemetry, StockLine, StockTelemetry, Telemetry, Trend } from '../control/types'
import { insidePerimeter, perimeterZones } from '../locatie/perimeter'
import type { Store } from '../store'
import { staleAfterSeconds } from './config'
import { parseCell } from './events'
import type { LiveFeed } from './feed'
import type { MinuteRow } from './sink'

const MIN = 60_000

/**
 * HOW EACH LIVE NUMBER IS WORKED OUT (the same rules are in the README). Where an event cannot say a thing, the rule below is used and the
 * metric carries `estimated: true`; nothing here makes a number look more exact than what arrived.
 *
 *  - entered / left / inside: exact, from the gate scans of the festival day (`gate_in`, `gate_out`); inside = entered - left.
 *  - gate rate: scans per minute over the last three minutes (time weighted).
 *  - gate queue (estimated): no scanner sees a queue. A gate running above 85% of its lane capacity is taken to be holding people back:
 *    queue = (rate - 0.85 * capacity) * 6, never negative. The capacity is the demo's per-gate figure, raised by the lanes the director opened.
 *  - sectors: with at least `MIN_PINGS` pings a minute on the festival ground, the people inside are spread over the sectors in the share of
 *    the pings that fall in each (the pings are a sample, scaled to the inside count): `sectors_basis: 'pings'`, not estimated. With fewer,
 *    the programme-based distribution of the simulator is used on the live inside count: `'programme'`, estimated.
 *  - stages' audience (estimated): the people of each sector go to the stages around it in proportion to how strongly each stage's act draws.
 *  - bar and stand stock: the start-of-day level of the place plus the deliveries recorded in the app plus the day's `stock_move` units,
 *    over the capacity of each product. A place that never sent a stock move stays at its start level and the metric is estimated.
 *  - stock pace: the units that left in the last ten minutes (negative moves), as a share of capacity, a minute.
 *  - bar and stand queue (estimated): payments a minute over the last three minutes; above what one point serves (bar 6, stand 5 a minute)
 *    each extra payment a minute stands for 4 (bar) or 5 (stand) people waiting.
 *  - sanitary blocks (estimated): there is no event for them. A block is 'aglomerat' when the people of the sectors it serves pass its
 *    capacity, otherwise 'ok'. A block is never reported 'indisponibil' from live data.
 *  - location: pings a minute per cell, the mean of the last five minutes, are the people with the location on; cells under 20 are
 *    hidden by the aggregation as everywhere.
 */
export const LIVE = {
  min_pings: 100,
  gate_busy: 0.85,
  gate_queue_minutes: 6,
  /** Payments a minute one point serves before a queue builds, and people in the queue for every payment a minute above it. */
  bar: { free: 6, queue: 4 },
  stand: { free: 5, queue: 5 },
  rate_minutes: 3,
  ping_minutes: 5,
  stock_rate_minutes: 10,
  channel_minutes: 10,
} as const

const KEY = (series: string, ref: string | null): string => `${series}|${ref ?? '*'}`

/** The minute rows of one feed, indexed so a sum over a stretch of minutes is a short loop. */
class Rows {
  private readonly map = new Map<string, Map<number, { count: number; amount: number }>>()
  constructor(rows: readonly MinuteRow[]) {
    const put = (key: string, r: MinuteRow): void => {
      let m = this.map.get(key)
      if (!m) this.map.set(key, (m = new Map()))
      const have = m.get(r.minute)
      if (have) {
        have.count += r.count
        have.amount += r.amount
      } else m.set(r.minute, { count: r.count, amount: r.amount })
    }
    for (const r of rows) {
      put(KEY(r.series, r.ref), r)
      put(KEY(r.series, null), r)
    }
  }
  /** The sum over the minutes that start in [from, to]. */
  sum(series: string, ref: string | null, from: number, to: number): { count: number; amount: number } {
    const m = this.map.get(KEY(series, ref))
    let count = 0
    let amount = 0
    if (m) for (const [minute, v] of m) if (minute >= from && minute <= to) {
        count += v.count
        amount += v.amount
      }
    return { count, amount }
  }
  /** A rate a minute over the last `span` minutes up to `t`: the minutes started in the stretch, divided by the time they cover. */
  rate(series: string, ref: string | null, t: number, span: number): { count: number; amount: number } {
    const start = Math.floor((t - span * MIN) / MIN) * MIN
    const minutes = Math.max(1, (t - start) / MIN)
    const s = this.sum(series, ref, start, t)
    return { count: s.count / minutes, amount: s.amount / minutes }
  }
  /** Every ref of a series, with the sum over [from, to]. */
  refs(series: string, from: number, to: number): Map<string, number> {
    const out = new Map<string, number>()
    const prefix = `${series}|`
    for (const [key, m] of this.map) {
      if (!key.startsWith(prefix) || key === `${prefix}*`) continue
      let n = 0
      for (const [minute, v] of m) if (minute >= from && minute <= to) n += v.count
      if (n > 0) out.set(key.slice(prefix.length), n)
    }
    return out
  }
  any(series: string, from: number, to: number): boolean {
    return this.sum(series, null, from, to).count > 0
  }
}

/** The number of pings a minute in each cell or zone, the mean of the last five minutes. */
export function pingRates(feed: LiveFeed | null, nowMs: number): Map<string, number> {
  if (!feed) return new Map()
  const rows = new Rows(feed.minutes)
  const start = Math.floor((nowMs - LIVE.ping_minutes * MIN) / MIN) * MIN
  const minutes = Math.max(1, (nowMs - start) / MIN)
  const out = new Map<string, number>()
  for (const [ref, n] of rows.refs('location_ping', start, nowMs)) out.set(ref, n / minutes)
  return out
}

const emptyFeed = (nowMs: number, openMs: number): LiveFeed => ({ at: nowMs, openMs, lastReceivedAt: null, minutes: [], days: [], failed: false })

const trendOf = (now: number, before: number): Trend => (now - before > 0.02 ? 'creste' : now - before < -0.02 ? 'scade' : 'stabil')

/**
 * The telemetry of the screen when the numbers come from events: the last two hours in steps of two minutes (the newest is `now`), built from
 * the minute aggregates of the feed, the day totals and the store's static data. A pure function of those. `feed` null (not loaded) reads as
 * nothing received, never as the simulation.
 */
export function liveTrace(store: Store, now: Date, feed: LiveFeed | null): Telemetry[] {
  const nowMs = now.getTime()
  const state = controlState(store)
  const ctl = controlClock(store, now)
  const uNow = festivalMinute(ctl)
  const f = feed ?? emptyFeed(nowMs, nowMs - (uNow - DAY.open) * MIN)
  const rows = new Rows(f.minutes)
  const g = groundOf(store, state.seed)
  const acts = actsOfDay(store, ctl)
  const staleAfter = staleAfterSeconds()
  const closed = uNow < DAY.open

  // the day totals per gate and per stock line
  const dayOf = (series: string, ref: string): { count: number; amount: number } => f.days.filter((d) => d.series === series && d.ref === ref).reduce((a, d) => ({ count: a.count + d.count, amount: a.amount + d.amount }), { count: 0, amount: 0 })
  const hasStockTotals = f.days.some((d) => d.series === 'stock_move')
  // events dated after T are not part of the day at T: the day total counts every row, so the rows after T come off
  const after = (series: string, ref: string | null, tMs: number): { count: number; amount: number } => rows.sum(series, ref, tMs + 1, nowMs + 11 * MIN)

  // pings: the distribution of people over the sectors, from now's rates
  const pings = pingRates(f, nowMs)
  const zones = perimeterZones(store)
  const ground = zones.find((z) => z.id === 'zona:perimetru') ?? null
  const onGround = (cx: number, cz: number): boolean => (ground ? insidePerimeter([ground], cx, cz) : insidePerimeter(zones, cx, cz))
  let groundPings = 0
  const sectorPings = g.sectors.map(() => 0)
  let allPings = 0
  for (const [ref, rate] of pings) {
    allPings += rate
    const cell = parseCell(ref)
    if (!cell || !onGround(cell.x, cell.z)) continue
    groundPings += rate
    g.sectors.forEach((s, i) => {
      const r = s.rect
      if (r && cell.x >= r.x0 && cell.x < r.x1 && cell.z >= r.z0 && cell.z < r.z1) sectorPings[i] += rate
    })
  }
  const byPings = groundPings >= LIVE.min_pings

  // the channels that sent something lately
  const recentFrom = Math.floor((nowMs - LIVE.channel_minutes * MIN) / MIN) * MIN
  const channels = {
    gates: rows.any('gate_in', recentFrom, nowMs) || rows.any('gate_out', recentFrom, nowMs),
    payments: rows.any('payment', recentFrom, nowMs),
    stock: rows.any('stock_move', recentFrom, nowMs),
    pings: allPings > 0,
  }
  const received = f.failed ? null : f.lastReceivedAt
  const freshness = received === null ? null : Math.max(0, Math.round((nowMs - received) / 1000))
  const all = channels.gates && channels.payments && channels.stock && channels.pings
  const paymentsNow = rows.rate('payment', null, nowMs, LIVE.rate_minutes)
  const noData = received === null
  const data: DataInfo = {
    source: all ? 'live' : noData || !(channels.gates || channels.payments || channels.stock || channels.pings) ? 'live' : 'mixed',
    freshness_seconds: freshness,
    stale: freshness !== null && freshness > staleAfter,
    no_data: noData,
    stale_after_seconds: staleAfter,
    live: {
      estimated: { gates_queue: true, sectors: !byPings, stages: true, bar_queue: true, stock: !hasStockTotals, sanitary: true, location: !channels.pings },
      sectors_basis: byPings ? 'pings' : 'programme',
      channels,
      payments_per_minute: Math.round(paymentsNow.count * 10) / 10,
      payments_bani_per_minute: Math.round(paymentsNow.amount),
      pings_per_minute: Math.round(allPings),
    },
  }

  // the places, each with its products
  const places = [...pointsOfKind(store, 'bar').map((p) => ({ p, kind: 'bar' as const })), ...pointsOfKind(store, 'stand').map((p) => ({ p, kind: 'stand' as const }))]
  const catalogue = new Map(places.map(({ p, kind }) => [p.id, productsOf(p.id, kind, state.seed)]))
  const delivered = [...store.stockMoves.values()]

  const stepTimes: number[] = []
  for (let k = TRACE_MINUTES / STEP; k >= 0; k--) stepTimes.push(nowMs - k * STEP * MIN)

  const frames = stepTimes.map((T) => {
    const u = uNow - (nowMs - T) / MIN
    const entered = g.gates.map((gate) => Math.max(0, dayOf('gate_in', gate.id).count - after('gate_in', gate.id, T).count))
    const left = g.gates.map((gate) => Math.max(0, dayOf('gate_out', gate.id).count - after('gate_out', gate.id, T).count))
    const enteredTotal = entered.reduce((a, b) => a + b, 0)
    const leftTotal = left.reduce((a, b) => a + b, 0)
    const inside = Math.max(0, enteredTotal - leftTotal)
    const gates: GateTelemetry[] = g.gates.map((gate, i) => {
      const perMinute = rows.rate('gate_in', gate.id, T, LIVE.rate_minutes).count
      const capacity = (GATE_PER_MINUTE[i] ?? 80) * gateCapacityFactor(state.levers, gate.id, T)
      return { id: gate.id, entered_total: Math.round(entered[i]), per_minute: Math.round(perMinute), queue: Math.round(Math.max(0, perMinute - LIVE.gate_busy * capacity) * LIVE.gate_queue_minutes) }
    })
    const dist = byPings ? null : distribute(store, g, acts, state, inside, u, T)
    const people = g.sectors.map((_, i) => (dist ? dist.people[i] : clamp(inside * (sectorPings[i] / groundPings), 0, g.capacity[i])))
    const audience = dist ? dist.audience : audienceFromSectors(g, acts, people, u)
    return { T, u, entered: enteredTotal, left: leftTotal, inside, gates, people, audience }
  })

  // stock at T: the level now, with what happened after T put back (only the last minutes of moves are read, so an older step keeps the oldest level)
  const stockFor = (point: { id: string }, kind: 'bar' | 'stand', T: number): StockTelemetry => {
    const products = catalogue.get(point.id) ?? []
    const start = startLevel(point.id, state.seed + (kind === 'stand' ? 3 : 0))
    const lines: StockLine[] = products.map((p) => {
      const total = dayOf('stock_move', `${point.id}|${p.sku}`).amount - after('stock_move', `${point.id}|${p.sku}`, T).amount
      const deliveries = delivered.filter((m) => m.work_point_id === point.id && m.sku === p.sku && Date.parse(m.at) <= T).reduce((n, m) => n + m.qty, 0)
      const neg = rows.sum('stock_move', `${point.id}|${p.sku}`, Math.floor((T - LIVE.stock_rate_minutes * MIN) / MIN) * MIN, T)
      const out = Math.max(0, -Math.min(0, neg.amount))
      return { sku: p.sku, level: clamp01(start + (deliveries + total) / p.capacity), rate: out / LIVE.stock_rate_minutes / p.capacity }
    })
    const level = aggregateLevel(products, lines.map((l) => l.level))
    const capSum = products.reduce((n, p) => n + p.capacity, 0)
    const rate = capSum === 0 ? 0 : products.reduce((n, p, i) => n + p.capacity * lines[i].rate, 0) / capSum
    const table = kind === 'bar' ? LIVE.bar : LIVE.stand
    const ppm = rows.rate('payment', point.id, T, LIVE.rate_minutes).count
    return { id: point.id, stock: level, lines, minutes_left: rate > 1e-9 && level > 0 ? Math.min(999, Math.round(level / rate)) : level > 0 ? null : 0, queue: Math.round(Math.max(0, ppm - table.free) * table.queue) }
  }

  const fills = frames.map((fr) => fr.people.map((p, i) => p / g.capacity[i]))
  return frames.map((fr, at) => {
    const sectors: SectorTelemetry[] = g.sectors.map((s, i) => {
      const fill = clamp01(fills[at][i])
      return { id: s.id, people: Math.round(fr.people[i]), capacity: g.capacity[i], fill, trend: at < 3 ? 'stabil' : trendOf(fill, fills[at - 3][i]) }
    })
    const stages: StageTelemetry[] = g.stages.map((s, i) => ({
      id: s.id,
      audience: Math.round(fr.audience[i] ?? 0),
      act: acts.find((a) => a.stage_id === s.id && fr.u >= a.start - PROGRAMME.rise && fr.u <= a.end + PROGRAMME.fall)?.name ?? null,
    }))
    const sanitary = g.blocks.map((b, j): { id: string; status: SanitaryStatus } => ({
      id: b.id,
      status: fr.people.reduce((n, p, i) => n + p * g.sectorToBlock[i][j], 0) / SERVICE.sanitary.capacity > 1 ? 'aglomerat' : 'ok',
    }))
    return {
      data,
      at: new Date(fr.T).toISOString(),
      clock: new Date(ctl.getTime() - (nowMs - fr.T)).toISOString(),
      open: !closed && fr.u <= DAY.last_entry + 240,
      totals: { entered: fr.entered, left: fr.left, inside: fr.inside },
      gates: fr.gates,
      sectors,
      stages,
      bars: places.filter((x) => x.kind === 'bar').map(({ p }) => stockFor(p, 'bar', fr.T)),
      stands: places.filter((x) => x.kind === 'stand').map(({ p }) => stockFor(p, 'stand', fr.T)),
      sanitary,
    }
  })
}

/** The audience of each stage from where the people are: every sector's people go to the stages around it in proportion to how strongly the act of each draws. */
function audienceFromSectors(g: Ground, acts: ReturnType<typeof actsOfDay>, people: number[], u: number): number[] {
  const pull = g.stages.map((st) => attraction(acts, st.id, u))
  const out = g.stages.map(() => 0)
  people.forEach((p, i) => {
    const weights = g.sectorToStage[i].map((w, s) => w * pull[s])
    const sum = weights.reduce((a, b) => a + b, 0)
    // the softener keeps a sector with no act nearby from sending everybody to the weakest one
    const share = sum / (sum + 0.1)
    weights.forEach((w, s) => {
      if (sum > 0) out[s] += p * SECTOR_SHARE * share * (w / sum)
    })
  })
  return out
}

/** For tests and the producers page: the unit hash the emitter uses to spread lanes. Kept here so both read one definition. */
export const laneOf = (gateId: string, k: number, lanes = 4): number => 1 + Math.floor(unit(`${gateId}:${k}`, 7) * lanes)
