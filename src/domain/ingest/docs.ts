import { z } from 'zod'
import { EVENT_KINDS, EVENT_SCHEMA_VERSION, MAX_BATCH, MAX_BODY_BYTES, SCHEMAS, type EventKind } from './events'

/** The JSON Schema of each kind of event, as the integrators' page shows it. Made from the very schemas that check the events. */
export function jsonSchemas(): Record<EventKind, unknown> {
  const out = {} as Record<EventKind, unknown>
  for (const k of EVENT_KINDS) out[k] = z.toJSONSchema(SCHEMAS[k], { target: 'draft-2020-12' })
  return out
}

/** One valid example per kind, with made-up hashes. */
export const EXAMPLES: Record<EventKind, Record<string, unknown>> = {
  gate_scan: { id: 'porti-0001-a1', source: 'porti', kind: 'gate_scan', ts: '2026-07-09T18:04:11Z', gate: 'poarta-1', dir: 'in', lane: 2, wristband: '3f5a1c9e7b2d40a68c1e5f9b7d3a2c10e4f6a8b0d2c4e6f8a1b3c5d7e9f0a2b4' },
  payment: { id: 'cashless-0001-a1', source: 'cashless', kind: 'payment', ts: '2026-07-09T18:04:15Z', place: 'bar-1', amount: 2400, items: 2, wristband: '3f5a1c9e7b2d40a68c1e5f9b7d3a2c10e4f6a8b0d2c4e6f8a1b3c5d7e9f0a2b4' },
  stock_move: { id: 'cashless-0002-a1', source: 'cashless', kind: 'stock_move', ts: '2026-07-09T18:04:15Z', place: 'bar-1', product: 'cola', delta: -2 },
  location_ping: { id: 'aplicatie-0001-a1', source: 'aplicatie', kind: 'location_ping', ts: '2026-07-09T18:04:20Z', cell: 'c:12:9', consent: '9c1e5f9b7d3a2c10e4f6a8b0d2c4e6f83f5a1c9e7b2d40a68c1e5f9b7d3a2c10' },
  staff_gate: { id: 'porti-0003-a1', source: 'porti', kind: 'staff_gate', ts: '2026-07-09T18:04:30Z', gate: 'poarta-1', dir: 'in', lane: 1, badge: '7d3a2c10e4f6a8b0d2c4e6f83f5a1c9e7b2d40a68c1e5f9b9c1e5f9b7d3a2c10', badge_type: 'staff' },
  staff_checkin: { id: 'porti-0002-a1', source: 'porti', kind: 'staff_checkin', ts: '2026-07-09T18:00:03Z', post: 'F47', place: 'poarta-1' },
  order_placed: { id: 'ticketing-0001-a1', source: 'ticketing', kind: 'order_placed', ts: '2026-07-09T10:15:00Z', order_ref: 'ORD-48213', customer_ref: '5d1f0c8a3e7b94a2c6d8e0f1a3b5c7d9e1f3a5b7c9d1e3f5a7b9c1d3e5f7a9b1', total: 64900, coupon: 'EARLY10', lines: [{ sku: 'bilet-3-zile', qty: 2 }] },
  ticket_issued: { id: 'ticketing-0002-a1', source: 'ticketing', kind: 'ticket_issued', ts: '2026-07-09T10:15:04Z', ticket_ref: 'TKT-90417', order_ref: 'ORD-48213', sku: 'bilet-3-zile', customer_ref: '5d1f0c8a3e7b94a2c6d8e0f1a3b5c7d9e1f3a5b7c9d1e3f5a7b9c1d3e5f7a9b1' },
  ticket_updated: { id: 'ticketing-0003-a1', source: 'ticketing', kind: 'ticket_updated', ts: '2026-07-09T16:40:00Z', ticket_ref: 'TKT-90417', change: 'checked_in' },
  order_refunded: { id: 'ticketing-0004-a1', source: 'ticketing', kind: 'order_refunded', ts: '2026-07-09T17:02:00Z', order_ref: 'ORD-48213', amount: 64900 },
}

export const CONTRACT = {
  version: EVENT_SCHEMA_VERSION,
  maxBatch: MAX_BATCH,
  maxBodyKb: MAX_BODY_BYTES / 1024,
}
