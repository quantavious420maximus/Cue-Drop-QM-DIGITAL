import { z } from 'zod'
import { productsOf } from '../financiar/stock-profile'
import { controlState } from '../control/state'
import { insidePerimeter, perimeterZones, PERIMETER_ZONES } from '../locatie/perimeter'
import type { Store } from '../store'
import { festivalDayOf } from '../time'
import { judgeTs, MAX_FUTURE_MS, MAX_PAST_MS } from './clock'

/**
 * The events a producer may send to Scena (`POST /api/ingest/events`). Small, versioned, and closed on purpose:
 *  - every object is strict, so a field that is not listed (an e-mail, a name, a phone number, a free text) is refused, not ignored;
 *  - people never appear. A wristband and a consent are opaque hashes made by the producer (32 to 64 hex characters); Scena never receives
 *    a raw wristband number, only checks the form of the hash and does not store it;
 *  - a location is a cell of the grid inside the perimeter, or one of the perimeter's zones, never a coordinate and never an identity.
 */
export const EVENT_SCHEMA_VERSION = 1

/** What the places on the ground send: counted per minute and per place, kept in the event store. */
export const TELEMETRY_KINDS = ['gate_scan', 'payment', 'stock_move', 'location_ping', 'staff_checkin', 'staff_gate'] as const
/** What the organiser's ticketing platform sends: orders and tickets. Not counted per minute; they feed the mirror (`domain/platform/mirror.ts`). */
export const TICKETING_KINDS = ['order_placed', 'ticket_issued', 'ticket_updated', 'order_refunded'] as const
export const EVENT_KINDS = [...TELEMETRY_KINDS, ...TICKETING_KINDS] as const

/** The kinds of accreditation a staff gate scan may carry. The gate event names the kind, never the person. */
export const BADGE_TYPES = ['staff', 'artist', 'partener', 'presa'] as const
export type BadgeType = (typeof BADGE_TYPES)[number]
export type TelemetryKind = (typeof TELEMETRY_KINDS)[number]
export type TicketingKind = (typeof TICKETING_KINDS)[number]
export type EventKind = (typeof EVENT_KINDS)[number]

/** The most events in one batch and the most bytes of one request. */
export const MAX_BATCH = 500
export const MAX_BODY_BYTES = 256 * 1024
/** The window of the sender's time around Scena's receive time: see `clock.ts`, where it is judged. */
export { MAX_FUTURE_MS, MAX_PAST_MS }
/** The most one event may stand for. Only the demo producer may send more than 1 (it samples: see `n` below). */
export const MAX_WEIGHT = 100_000

/** A hash made by the producer: 32 to 64 hex characters. */
export const OPAQUE_HASH = /^[0-9a-f]{32,64}$/i
const ID = /^[A-Za-z0-9][A-Za-z0-9_.:-]{5,63}$/
const REF = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/
/** A cell of the location grid: `c:<column>:<row>` (the layout has negative coordinates, so a negative index is valid), the grid being the one the heat field uses (4 layout units a side). */
export const CELL_ID = /^c:(-?\d{1,3}):(-?\d{1,3})$/
/** A zone of the perimeter: `z:<zone>`. */
export const ZONE_ID = /^z:([a-z0-9-]{1,32})$/

/** The fields every event has. */
const common = {
  v: z.literal(EVENT_SCHEMA_VERSION).optional(),
  /** Unique per event, chosen by the producer: sending the same id again changes nothing. */
  id: z.string().regex(ID),
  /** The registered producer that sends it. It must be the one the key belongs to. */
  source: z.string().regex(/^[a-z0-9-]{2,32}$/),
  /** When it happened, by the sender's clock (ISO 8601 with an offset). Kept as an instant in UTC; Scena's own receive time is kept beside it (`received_at`). */
  ts: z.iso.datetime({ offset: true }),
}
/** What only the places on the ground may add: a weight and the demo's clock epoch. A ticketing event is not counted, so it has neither. */
const base = {
  ...common,
  /** How many identical events this one stands for (default 1). Only the demo producer may send more than 1: it samples the simulation and keeps the counts right with this. */
  n: z.number().int().min(1).max(MAX_WEIGHT).optional(),
  /** The demo emitter's clock epoch: it changes whenever the demo's simulated period is restarted, and the screens count only the current one. Only the demo producer may send it; real producers never have one. */
  epoch: z.number().int().min(1).max(1_000_000).optional(),
}

export const gateScanSchema = z.strictObject({ ...base, kind: z.literal('gate_scan'), gate: z.string().regex(REF), dir: z.enum(['in', 'out']), lane: z.number().int().min(1).max(64), wristband: z.string().regex(OPAQUE_HASH) })
export const paymentSchema = z.strictObject({ ...base, kind: z.literal('payment'), place: z.string().regex(REF), amount: z.number().int().min(0).max(10_000_000), items: z.number().int().min(1).max(500), wristband: z.string().regex(OPAQUE_HASH) })
export const stockMoveSchema = z.strictObject({ ...base, kind: z.literal('stock_move'), place: z.string().regex(REF), product: z.string().regex(REF), delta: z.number().int().min(-1_000_000).max(1_000_000).refine((d) => d !== 0, 'delta zero') })
export const locationPingSchema = z.strictObject({ ...base, kind: z.literal('location_ping'), cell: z.string().regex(/^(c:-?\d{1,3}:-?\d{1,3}|z:[a-z0-9-]{1,32})$/), consent: z.string().regex(OPAQUE_HASH) })
export const staffCheckinSchema = z.strictObject({ ...base, kind: z.literal('staff_checkin'), post: z.string().regex(REF), place: z.string().regex(REF) })

/** A staff, artist, partner or press accreditation read at a gate: its own kind, so it is never counted as a participant. The badge is an opaque hash made by the producer, like a wristband. */
export const staffGateSchema = z.strictObject({ ...base, kind: z.literal('staff_gate'), gate: z.string().regex(REF), dir: z.enum(['in', 'out']), lane: z.number().int().min(1).max(64), badge: z.string().regex(OPAQUE_HASH), badge_type: z.enum(BADGE_TYPES) })

/** The events of the places on the ground. */
export const eventSchema = z.discriminatedUnion('kind', [gateScanSchema, paymentSchema, stockMoveSchema, locationPingSchema, staffCheckinSchema, staffGateSchema])
export type IngestEvent = z.infer<typeof eventSchema>

/**
 * The events of the ticketing platform. The platform owns tickets and orders; Scena only hears what happened there. The ids are the platform's own
 * (`order_ref`, `ticket_ref`, `sku`: Scena does not check them against its own catalogue), and a person is only ever `customer_ref`, an opaque hash
 * the platform makes (never an e-mail, a name or a phone number: a field that is not listed is refused). Money is in bani.
 */
const EXTERNAL_REF = /^[A-Za-z0-9][A-Za-z0-9_.:-]{2,63}$/
export const TICKET_CHANGES = ['personalized', 'checked_in', 'transferred'] as const
export type TicketChange = (typeof TICKET_CHANGES)[number]
export const MAX_ORDER_LINES = 50
export const MAX_MONEY = 100_000_000

export const orderPlacedSchema = z.strictObject({
  ...common,
  kind: z.literal('order_placed'),
  order_ref: z.string().regex(EXTERNAL_REF),
  customer_ref: z.string().regex(OPAQUE_HASH),
  /** What the buyer paid, in bani, fees included. */
  total: z.number().int().min(0).max(MAX_MONEY),
  /** The coupon code the order used, if any. */
  coupon: z.string().regex(/^[A-Za-z0-9_-]{2,32}$/).optional(),
  lines: z.array(z.strictObject({ sku: z.string().regex(REF), qty: z.number().int().min(1).max(100) })).min(1).max(MAX_ORDER_LINES),
})
export const ticketIssuedSchema = z.strictObject({ ...common, kind: z.literal('ticket_issued'), ticket_ref: z.string().regex(EXTERNAL_REF), order_ref: z.string().regex(EXTERNAL_REF), sku: z.string().regex(REF), customer_ref: z.string().regex(OPAQUE_HASH) })
export const ticketUpdatedSchema = z
  .strictObject({ ...common, kind: z.literal('ticket_updated'), ticket_ref: z.string().regex(EXTERNAL_REF), change: z.enum(TICKET_CHANGES), customer_ref: z.string().regex(OPAQUE_HASH).optional() })
  .refine((e) => (e.change === 'transferred') === (e.customer_ref !== undefined), { path: ['customer_ref'], message: 'customer_ref only with transferred' })
export const orderRefundedSchema = z.strictObject({ ...common, kind: z.literal('order_refunded'), order_ref: z.string().regex(EXTERNAL_REF), /** What went back to the buyer, in bani. */ amount: z.number().int().min(1).max(MAX_MONEY) })

export const ticketingEventSchema = z.discriminatedUnion('kind', [orderPlacedSchema, ticketIssuedSchema, ticketUpdatedSchema, orderRefundedSchema])
export type TicketingEvent = z.infer<typeof ticketingEventSchema>
export const isTicketingEvent = (e: { kind: string }): e is TicketingEvent => (TICKETING_KINDS as readonly string[]).includes(e.kind)

/** Every event a producer may send. */
export const anyEventSchema = z.discriminatedUnion('kind', [gateScanSchema, paymentSchema, stockMoveSchema, locationPingSchema, staffCheckinSchema, staffGateSchema, orderPlacedSchema, ticketIssuedSchema, ticketUpdatedSchema, orderRefundedSchema])
export type AnyEvent = z.infer<typeof anyEventSchema>

export const SCHEMAS: Record<EventKind, z.ZodType> = {
  gate_scan: gateScanSchema,
  payment: paymentSchema,
  stock_move: stockMoveSchema,
  location_ping: locationPingSchema,
  staff_checkin: staffCheckinSchema,
  staff_gate: staffGateSchema,
  order_placed: orderPlacedSchema,
  ticket_issued: ticketIssuedSchema,
  ticket_updated: ticketUpdatedSchema,
  order_refunded: orderRefundedSchema,
}

/** The reasons an event is refused, in words a producer can act on. */
export const REJECT_REASONS = {
  unsupported_version: 'Versiunea schemei (v) nu este acceptată. Azi se acceptă doar v 1.',
  schema: 'Forma evenimentului nu respectă schema (câmp lipsă, în plus sau cu valoare greșită).',
  source_mismatch: 'Câmpul source nu este producătorul căruia îi aparține cheia.',
  kind_not_allowed: 'Acest producător nu are voie să trimită acest tip de eveniment.',
  weight_not_allowed: 'Doar emițătorul demo poate trimite n mai mare ca 1.',
  epoch_not_allowed: 'Doar emițătorul demo poate trimite epoch.',
  unknown_gate: 'Poarta nu există.',
  unknown_place: 'Locul nu există.',
  unknown_product: 'Produsul nu există la acest loc.',
  unknown_post: 'Postul nu există.',
  ts_future: 'Ora este cu mai mult de 10 minute în viitor.',
  ts_past: 'Ora este cu mai mult de 24 de ore în trecut.',
  outside_perimeter: 'Celula sau zona este în afara perimetrului în care se colectează locația.',
  duplicate_in_batch: 'Același id apare de două ori în lot.',
  unknown_order: 'Comanda nu există în oglindă: trimite întâi order_placed, apoi retrimite.',
  unknown_ticket: 'Biletul nu există în oglindă: trimite întâi ticket_issued, apoi retrimite.',
  ref_exists: 'O comandă sau un bilet cu acest ref există deja (cu alt id de eveniment).',
  refund_exceeds_total: 'Suma rambursată depășește totalul comenzii.',
} as const
export type RejectReason = keyof typeof REJECT_REASONS

/** What the store knows that an event may point at. Built once per batch. */
export interface Refs {
  gates: ReadonlySet<string>
  /** Bars and stands: the places where people pay and stock moves. */
  places: ReadonlySet<string>
  /** Every work point (a staff check-in may be at any of them). */
  workPoints: ReadonlySet<string>
  products: ReadonlyMap<string, ReadonlySet<string>>
  posts: ReadonlySet<string>
  /** The outlines of the perimeter, for the cells. */
  perimeter: ReturnType<typeof perimeterZones>
  zoneIds: ReadonlySet<string>
}

export function refsOf(store: Store): Refs {
  const seed = controlState(store).seed
  const gates = new Set<string>()
  const places = new Set<string>()
  const products = new Map<string, ReadonlySet<string>>()
  for (const w of store.workPoints.values()) {
    if (w.kind === 'poarta') gates.add(w.id)
    if (w.kind === 'bar' || w.kind === 'stand') {
      places.add(w.id)
      products.set(w.id, new Set(productsOf(w.id, w.kind, seed).map((p) => p.sku)))
    }
  }
  return { gates, places, workPoints: new Set([...store.workPoints.values()].map((w) => w.id)), products, posts: new Set([...store.posts.values()].map((p) => p.id)), perimeter: perimeterZones(store), zoneIds: new Set(PERIMETER_ZONES) }
}

/** The grid of the heat field: a cell is 4 layout units a side, the same as `CELL` in `locatie/population`. */
export const GRID = 4
export const cellCentre = (ix: number, iz: number): { x: number; z: number } => ({ x: ix * GRID + GRID / 2, z: iz * GRID + GRID / 2 })

/** `c:3:7` to its centre, or null for a zone id or a malformed one. */
export function parseCell(id: string): { x: number; z: number } | null {
  const m = CELL_ID.exec(id)
  return m ? cellCentre(Number(m[1]), Number(m[2])) : null
}

export type Checked = { ok: true; event: AnyEvent } | { ok: false; reason: RejectReason }

/** The checks that need the store and the clock: every id must exist, the time must be sane, a location must be inside the perimeter. */
export function checkRefs(event: AnyEvent, refs: Refs, receivedAt: Date): Checked {
  const verdict = judgeTs(Date.parse(event.ts), receivedAt.getTime())
  if (verdict !== 'ok') return { ok: false, reason: verdict }
  switch (event.kind) {
    case 'order_placed':
    case 'ticket_issued':
    case 'ticket_updated':
    case 'order_refunded':
      break // the platform's own ids: nothing of Scena's to check them against
    case 'gate_scan':
    case 'staff_gate':
      if (!refs.gates.has(event.gate)) return { ok: false, reason: 'unknown_gate' }
      break
    case 'payment':
      if (!refs.places.has(event.place)) return { ok: false, reason: 'unknown_place' }
      break
    case 'stock_move':
      if (!refs.places.has(event.place)) return { ok: false, reason: 'unknown_place' }
      if (!refs.products.get(event.place)?.has(event.product)) return { ok: false, reason: 'unknown_product' }
      break
    case 'location_ping': {
      const cell = parseCell(event.cell)
      if (cell) {
        if (refs.perimeter.length === 0 || !insidePerimeter(refs.perimeter, cell.x, cell.z)) return { ok: false, reason: 'outside_perimeter' }
      } else {
        const zone = ZONE_ID.exec(event.cell)
        if (!zone || !refs.zoneIds.has(zone[1])) return { ok: false, reason: 'outside_perimeter' }
      }
      break
    }
    case 'staff_checkin':
      if (!refs.posts.has(event.post)) return { ok: false, reason: 'unknown_post' }
      if (!refs.workPoints.has(event.place)) return { ok: false, reason: 'unknown_place' }
      break
  }
  return { ok: true, event }
}

/** One row as it is kept: no hash, no person, only what the aggregates and an audit need. */
export interface StoredEvent {
  id: string
  source: string
  kind: TelemetryKind
  /** The sender's time, as an instant in UTC. The aggregates count the event in the minute and the festival day this names. */
  ts: string
  /** Scena's time when the batch reached the door (ISO, UTC). Never the sender's and never the demo clock. */
  received_at: string
  /** What the event is about: the gate, the place, `place|product`, the cell or zone. */
  ref: string
  n: number
  /** Bani for a payment, units (signed) for a stock move, 0 otherwise. Per event: the aggregate multiplies it by `n`. */
  amount: number
  payload: Record<string, string | number>
}

export function toStored(event: IngestEvent, receivedAt: Date): StoredEvent {
  const stored = { ...toStoredBase(event), received_at: receivedAt.toISOString() }
  return event.epoch ? { ...stored, payload: { ...stored.payload, epoch: event.epoch } } : stored
}

function toStoredBase(event: IngestEvent): Omit<StoredEvent, 'received_at'> {
  const n = event.n ?? 1
  switch (event.kind) {
    case 'gate_scan':
      return { id: event.id, source: event.source, kind: event.kind, ts: new Date(event.ts).toISOString(), ref: event.gate, n, amount: 0, payload: { dir: event.dir, lane: event.lane } }
    case 'payment':
      return { id: event.id, source: event.source, kind: event.kind, ts: new Date(event.ts).toISOString(), ref: event.place, n, amount: event.amount, payload: { items: event.items } }
    case 'stock_move':
      return { id: event.id, source: event.source, kind: event.kind, ts: new Date(event.ts).toISOString(), ref: `${event.place}|${event.product}`, n, amount: event.delta, payload: {} }
    case 'location_ping':
      return { id: event.id, source: event.source, kind: event.kind, ts: new Date(event.ts).toISOString(), ref: event.cell, n, amount: 0, payload: {} }
    case 'staff_checkin':
      return { id: event.id, source: event.source, kind: event.kind, ts: new Date(event.ts).toISOString(), ref: event.place, n, amount: 0, payload: { post: event.post } }
    case 'staff_gate':
      return { id: event.id, source: event.source, kind: event.kind, ts: new Date(event.ts).toISOString(), ref: event.gate, n, amount: 0, payload: { dir: event.dir, lane: event.lane, type: event.badge_type } }
  }
}

/** The series the aggregates are kept in. */
export const SERIES = ['gate_in', 'gate_out', 'payment', 'stock_move', 'location_ping', 'staff_checkin', 'staff_in', 'staff_out'] as const
export type Series = (typeof SERIES)[number]

/** A gate scan splits by direction into the public series; a staff gate scan into its own two, which no public figure reads. */
export const seriesOf = (e: Pick<StoredEvent, 'kind' | 'payload'>): Series => (e.kind === 'gate_scan' ? (e.payload.dir === 'out' ? 'gate_out' : 'gate_in') : e.kind === 'staff_gate' ? (e.payload.dir === 'out' ? 'staff_out' : 'staff_in') : e.kind)

/** The festival day an instant belongs to, as `YYYY-MM-DD`: the day turns at 06:00 on the wall clock of Bucharest (`domain/time.ts`), the same cut the trigger in `scena_events.sql` makes. */
export const dayKeyOf = (ms: number): string => festivalDayOf(ms)
/** The epoch an event was sent in (0: none, as every real producer's events). */
export const epochOf = (e: Pick<StoredEvent, 'payload'>): number => (typeof e.payload.epoch === 'number' ? e.payload.epoch : 0)
/** The `kind` of the aggregate rows: the series, with `.e<epoch>` when the event has an epoch (the trigger in scena_events.sql does the same). */
export const aggregateKind = (series: Series, epoch: number): string => (epoch > 0 ? `${series}.e${epoch}` : series)
export function parseAggregateKind(kind: string): { series: Series; epoch: number } | null {
  const m = /^([a-z_]+)(?:\.e(\d+))?$/.exec(kind)
  return m && (SERIES as readonly string[]).includes(m[1]) ? { series: m[1] as Series, epoch: m[2] ? Number(m[2]) : 0 } : null
}
/** The kinds to ask for to get a series with the events of no epoch and of `epoch`. */
export const kindsFor = (series: readonly Series[], epoch: number | undefined): string[] => series.flatMap((s) => (epoch && epoch > 0 ? [s, aggregateKind(s, epoch)] : [s]))
export const minuteOf = (ms: number): number => Math.floor(ms / 60_000) * 60_000
