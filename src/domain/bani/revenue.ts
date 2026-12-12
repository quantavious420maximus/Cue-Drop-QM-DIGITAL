import { clockText } from '../control/curves'
import { festivalMinute, FESTIVAL_DAYS, DAY_LABELS, instantOf } from '../control/programme'
import { controlClock, controlState } from '../control/state'
import { DAY, groundOf, simulatedTrace } from '../control/telemetry'
import { productsOf } from '../financiar/stock-profile'
import { dataSourceOf } from '../ingest/config'
import { dayKeyOf } from '../ingest/events'
import type { Store } from '../store'
import type { Bani } from '../types'
import { revenueFeedOf, type RevenueFeed } from './feed'
import { basketOf, paymentsPerMinute } from './rate'
import { ticketing } from '../platform'

const MIN = 60_000

export type Source = 'simulator' | 'live'

/** What the model says people load on their wristbands, as a share of what the bars and stands take in (demo model, not an event). */
export const TOPUP_SHARE = 1.12

export interface PlaceAgg {
  id: string
  name: string
  kind: 'bar' | 'stand'
  bani: Bani
  payments: number
}

/** One day's sales as the two sources both give them: per place, per festival hour, and the units that left the shelves. */
export interface Snapshot {
  places: Map<string, PlaceAgg>
  /** Festival hour (14 to 29) to bani and payments, bars and stands apart. */
  hours: Map<number, { bars: Bani; stands: Bani; payments: number }>
  /** `place|sku` to units that left. */
  units: Map<string, { place: string; sku: string; name: string; units: number }>
}

const emptySnapshot = (): Snapshot => ({ places: new Map(), hours: new Map(), units: new Map() })

function addTo(s: Snapshot, store: Store, placeId: string, hour: number, bani: number, payments: number): void {
  const point = store.workPoints.get(placeId)
  if (!point || (point.kind !== 'bar' && point.kind !== 'stand')) return
  const p = s.places.get(placeId) ?? { id: placeId, name: point.display_name, kind: point.kind, bani: 0, payments: 0 }
  p.bani += bani
  p.payments += payments
  s.places.set(placeId, p)
  const h = s.hours.get(hour) ?? { bars: 0, stands: 0, payments: 0 }
  if (point.kind === 'bar') h.bars += bani
  else h.stands += bani
  h.payments += payments
  s.hours.set(hour, h)
}

function roundSnapshot(s: Snapshot): Snapshot {
  for (const p of s.places.values()) {
    p.bani = Math.round(p.bani)
    p.payments = Math.round(p.payments)
  }
  for (const h of s.hours.values()) {
    h.bars = Math.round(h.bars)
    h.stands = Math.round(h.stands)
    h.payments = Math.round(h.payments)
  }
  for (const u of s.units.values()) u.units = Math.round(u.units)
  return s
}

/**
 * The simulated sales of the festival day up to `at`: the same pass that gives Event Control its numbers, and the same payment rate the demo
 * emitter sends. Pure, deterministic, labelled simulated wherever it is shown.
 */
export function simulatedSales(store: Store, at: Date): Snapshot {
  const seed = controlState(store).seed
  const trace = simulatedTrace(store, at, 24 * 60)
  const g = groundOf(store, seed)
  const out = emptySnapshot()
  const catalogue = new Map<string, ReturnType<typeof productsOf>>()
  for (const w of [...g.bars, ...g.stands]) catalogue.set(w.id, productsOf(w.id, w.kind === 'bar' ? 'bar' : 'stand', seed))
  for (let i = 1; i < trace.length; i++) {
    const prev = trace[i - 1]
    const s = trace[i]
    const dt = (Date.parse(s.at) - Date.parse(prev.at)) / MIN
    if (dt <= 0 || s.totals.entered <= 0) continue
    const hour = Math.floor((festivalMinute(new Date(s.clock)) - dt / 2) / 60)
    ;(['bar', 'stand'] as const).forEach((kind) => {
      const list = kind === 'bar' ? g.bars : g.stands
      list.forEach((p, j) => {
        const pay = paymentsPerMinute(g, s, kind, j) * dt
        addTo(out, store, p.id, hour, pay * basketOf(p.id, seed), pay)
        const before = (kind === 'bar' ? prev.bars : prev.stands).find((x) => x.id === p.id)
        const after = (kind === 'bar' ? s.bars : s.stands).find((x) => x.id === p.id)
        const products = catalogue.get(p.id) ?? []
        products.forEach((pr, k) => {
          const drop = (before?.lines[k]?.level ?? 0) - (after?.lines[k]?.level ?? 0)
          if (drop <= 0) return
          const key = `${p.id}|${pr.sku}`
          const have = out.units.get(key) ?? { place: p.id, sku: pr.sku, name: pr.name, units: 0 }
          have.units += drop * pr.capacity
          out.units.set(key, have)
        })
      })
    })
  }
  return roundSnapshot(out)
}

/** The same shape from the payments that arrived: minute rows of the festival day `day` (up to `untilMinute` of its clock when given), and its stock moves. */
export function liveSales(store: Store, feed: RevenueFeed, day: string, untilClock: number | null): Snapshot {
  const out = emptySnapshot()
  for (const r of feed.minutes) {
    if (r.series !== 'payment' || dayKeyOf(r.minute) !== day) continue
    const m = festivalMinute(controlClock(store, new Date(r.minute)))
    if (untilClock !== null && m > untilClock) continue
    addTo(out, store, r.ref, Math.floor(m / 60), r.amount, r.count)
  }
  for (const d of feed.days) {
    if (d.series !== 'stock_move' || d.day !== day || d.amount >= 0) continue
    const [place, sku] = d.ref.split('|')
    const point = store.workPoints.get(place)
    if (!point || (point.kind !== 'bar' && point.kind !== 'stand')) continue
    const name = productsOf(place, point.kind, controlState(store).seed).find((p) => p.sku === sku)?.name ?? sku
    out.units.set(d.ref, { place, sku, name, units: -d.amount })
  }
  return roundSnapshot(out)
}

export interface HourRow {
  hour: number
  label: string
  bars: Bani
  stands: Bani
  /** Null in Live: the producers send no top-ups. */
  topup: Bani | null
  payments: number
}

export interface DayRow {
  id: string
  label: string
  bars: Bani
  stands: Bani
  topup: Bani | null
  payments: number
  basket: Bani | null
  /** The day was simulated up to its end, or it is the one in progress. */
  state: 'incheiata' | 'in_curs' | 'urmeaza'
}

export interface TicketRow {
  day: string
  orders: number
  bani: Bani
}

export interface ProductRow {
  sku: string
  name: string
  units: number
  /** Share of all the units of the day, 0 to 1. */
  share: number
}

export interface Comparison {
  previous_label: string
  /** The spending of bars and stands up to the same hour of the previous day, and up to now today. */
  same_hour: { today: Bani; previous: Bani; delta_pct: number | null }
  previous_full: Bani | null
}

export interface RevenueView {
  source: Source
  /** „simulat” or „live”: the word the page prints next to every figure. */
  label: string
  note: string
  clock: string
  day: string
  day_label: string
  no_data: boolean
  hours: HourRow[]
  days: DayRow[]
  places: PlaceAgg[]
  products: ProductRow[]
  tickets: { total: Bani; orders: number; average: Bani | null; by_day: TicketRow[] }
  totals: { bars: Bani; stands: Bani; spend: Bani; topup: Bani | null; payments: number; basket: Bani | null }
  compare: Comparison | null
  /** The festival day's own clock minute, for the same-hour comparison. */
  minute: number
}

const sumHours = (s: Snapshot) => [...s.hours.values()].reduce((n, h) => ({ bars: n.bars + h.bars, stands: n.stands + h.stands, payments: n.payments + h.payments }), { bars: 0, stands: 0, payments: 0 })

export function ticketsOf(store: Store): RevenueView['tickets'] {
  const by = new Map<string, TicketRow>()
  let total = 0
  for (const o of ticketing(store).orders()) {
    const day = o.placed_at.slice(0, 10)
    const row = by.get(day) ?? { day, orders: 0, bani: 0 }
    row.orders += 1
    row.bani += o.totals.grand_total
    by.set(day, row)
    total += o.totals.grand_total
  }
  const orders = ticketing(store).orderCount()
  return { total, orders, average: orders > 0 ? Math.round(total / orders) : null, by_day: [...by.values()].sort((a, b) => b.day.localeCompare(a.day)) }
}

const pct = (a: number, b: number): number | null => (b > 0 ? Math.round(((a - b) / b) * 100) : null)

/** The hours of the day from the gates' opening to the last hour with a sale (at least up to now), as rows. */
function hourRows(s: Snapshot, source: Source, minute: number): HourRow[] {
  const first = Math.floor(DAY.open / 60)
  const last = Math.max(first, Math.floor(minute / 60), ...s.hours.keys())
  const rows: HourRow[] = []
  for (let h = first; h <= Math.min(last, 29); h++) {
    const v = s.hours.get(h) ?? { bars: 0, stands: 0, payments: 0 }
    rows.push({ hour: h, label: `${clockText(h * 60)}`, bars: v.bars, stands: v.stands, topup: source === 'simulator' ? Math.round((v.bars + v.stands) * TOPUP_SHARE) : null, payments: v.payments })
  }
  return rows
}

function productRows(s: Snapshot): ProductRow[] {
  const bySku = new Map<string, { sku: string; name: string; units: number }>()
  for (const u of s.units.values()) {
    const have = bySku.get(u.name) ?? { sku: u.sku, name: u.name, units: 0 }
    have.units += u.units
    bySku.set(u.name, have)
  }
  const total = [...bySku.values()].reduce((n, p) => n + p.units, 0)
  return [...bySku.values()].sort((a, b) => b.units - a.units || a.name.localeCompare(b.name, 'ro')).slice(0, 8).map((p) => ({ ...p, share: total > 0 ? p.units / total : 0 }))
}

/** A simulated festival day up to its end (the real instant that falls on the day's last minute under the demo clock). */
function endOfDay(store: Store, day: string): Date {
  return new Date(instantOf(day, DAY.closed - 1).getTime() - controlState(store).clock_offset_min * MIN)
}

/**
 * The money page's whole answer. The simulation or the events, whichever the organiser chose (the same switch as everywhere), through one
 * function: nothing here reads a second source. Tickets come from the demo shop's test orders in both.
 */
export function revenueView(store: Store, now: Date): RevenueView {
  const source: Source = dataSourceOf(store) === 'live' ? 'live' : 'simulator'
  const ctl = controlClock(store, now)
  const minute = festivalMinute(ctl)
  const dayId = festivalDayKey(store, now)
  const tickets = ticketsOf(store)
  if (source === 'live') {
    const feed = revenueFeedOf(store)
    const today = liveSales(store, feed ?? emptyFeed(now), feed?.today ?? dayKeyOf(now.getTime()), null)
    const prevKey = feed?.previous ?? dayKeyOf(now.getTime() - 24 * 60 * MIN)
    const prevSame = liveSales(store, feed ?? emptyFeed(now), prevKey, minute)
    const prevFull = liveSales(store, feed ?? emptyFeed(now), prevKey, null)
    const t = sumHours(today)
    const spend = t.bars + t.stands
    const prevSpend = sumHours(prevSame).bars + sumHours(prevSame).stands
    const prevAll = sumHours(prevFull)
    return {
      source,
      label: 'live',
      note: feed?.failed ? 'Evenimentele nu au putut fi citite acum.' : 'Din plățile primite de la producători. Încărcările nu vin ca evenimente, așa că nu se arată. Produsele sunt unitățile ieșite din stoc.',
      clock: clockText(minute),
      day: feed?.today ?? dayId,
      day_label: dayLabel(store, now),
      no_data: !feed || feed.failed || t.payments === 0,
      hours: hourRows(today, source, minute),
      days: liveDays(store, feed, tickets, minute),
      places: [...today.places.values()].sort((a, b) => b.bani - a.bani),
      products: productRows(today),
      tickets,
      totals: { bars: t.bars, stands: t.stands, spend, topup: null, payments: t.payments, basket: t.payments > 0 ? Math.round(spend / t.payments) : null },
      compare: { previous_label: 'ziua precedentă', same_hour: { today: spend, previous: prevSpend, delta_pct: pct(spend, prevSpend) }, previous_full: prevAll.payments > 0 ? prevAll.bars + prevAll.stands : null },
      minute,
    }
  }
  const today = simulatedSales(store, now)
  const prevAt = new Date(now.getTime() - 24 * 60 * MIN)
  const prevDay = simulatedSales(store, endOfDay(store, festivalDayOf(prevAt, store)))
  const prevSame = simulatedSales(store, prevAt)
  const t = sumHours(today)
  const spend = t.bars + t.stands
  const ps = sumHours(prevSame)
  const pf = sumHours(prevDay)
  return {
    source,
    label: 'simulat',
    note: 'Cifre simulate din mulțimea din jurul fiecărui loc, cu aceeași rată de plată pe care o trimite emițătorul demo. Încărcările sunt un model (112% din cheltuieli), nu un eveniment.',
    clock: clockText(minute),
    day: dayId,
    day_label: dayLabel(store, now),
    no_data: false,
    hours: hourRows(today, source, minute),
    days: simulatedDays(store, now, today, tickets),
    places: [...today.places.values()].sort((a, b) => b.bani - a.bani),
    products: productRows(today),
    tickets,
    totals: { bars: t.bars, stands: t.stands, spend, topup: Math.round(spend * TOPUP_SHARE), payments: t.payments, basket: t.payments > 0 ? Math.round(spend / t.payments) : null },
    compare: { previous_label: 'ziua precedentă (simulată)', same_hour: { today: spend, previous: ps.bars + ps.stands, delta_pct: pct(spend, ps.bars + ps.stands) }, previous_full: pf.bars + pf.stands },
    minute,
  }
}

const emptyFeed = (now: Date): RevenueFeed => ({ at: now.getTime(), today: dayKeyOf(now.getTime()), previous: dayKeyOf(now.getTime() - 24 * 60 * MIN), minutes: [], days: [], failed: false })

/** The programme day (`2026-07-09`) the clock of `now` is in. */
function festivalDayKey(store: Store, now: Date): string {
  return festivalDayOf(now, store)
}

function festivalDayOf(at: Date, store: Store): string {
  const ctl = controlClock(store, at)
  return new Date(ctl.getTime() - 6 * 60 * MIN).toISOString().slice(0, 10)
}

function dayLabel(store: Store, now: Date): string {
  const d = festivalDayOf(now, store)
  return DAY_LABELS[d] ?? d
}

function simulatedDays(store: Store, now: Date, today: Snapshot, tickets: RevenueView['tickets']): DayRow[] {
  void tickets
  const here = festivalDayOf(now, store)
  return FESTIVAL_DAYS.map((d): DayRow => {
    const snap = d === here ? today : simulatedSales(store, endOfDay(store, d))
    const t = sumHours(snap)
    const spend = t.bars + t.stands
    const state: DayRow['state'] = d === here ? 'in_curs' : (FESTIVAL_DAYS as readonly string[]).indexOf(d) < (FESTIVAL_DAYS as readonly string[]).indexOf(here) || !(FESTIVAL_DAYS as readonly string[]).includes(here) ? 'incheiata' : 'urmeaza'
    return { id: d, label: DAY_LABELS[d] ?? d, bars: t.bars, stands: t.stands, topup: Math.round(spend * TOPUP_SHARE), payments: t.payments, basket: t.payments > 0 ? Math.round(spend / t.payments) : null, state }
  })
}

function liveDays(store: Store, feed: RevenueFeed | null, tickets: RevenueView['tickets'], minute: number): DayRow[] {
  void tickets
  void minute
  if (!feed) return []
  return [feed.previous, feed.today].map((day): DayRow => {
    const s = liveSales(store, feed, day, null)
    const t = sumHours(s)
    return { id: day, label: day === feed.today ? 'Ziua de azi' : 'Ziua precedentă', bars: t.bars, stands: t.stands, topup: null, payments: t.payments, basket: t.payments > 0 ? Math.round((t.bars + t.stands) / t.payments) : null, state: day === feed.today ? 'in_curs' : 'incheiata' }
  })
}
