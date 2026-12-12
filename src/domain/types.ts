/** Integer bani (1 RON = 100 bani). */
export type Bani = number

export type FeeType = 'fixed' | 'percent'

export interface Product {
  product_id: number
  sku: string
  name: string
  sort_order: number
  ticket_group: 'tickets' | 'accommodation' | null
  /** null means not purchasable. */
  price: Bani | null
  fee_type: FeeType
  /** RON when fee_type is 'fixed', a percentage of price when 'percent'. */
  fee_amount: number
  stock: number
  stock_synthetic: boolean
  nr_of_days: number | null
  special_from_date: string | null
  special_to_date: string | null
  access_right_date_start: string | null
  access_right_date_end: string | null
  installments_enabled: boolean
  installments_max_count: number | null
  installments_last_payment_date: string | null
  source: string
  read_at: string
  /** Which shop sells it. Absent means the default shop, `bp`. */
  store_code?: string
}

export type Result<T> =
  | { ok: true; value: T }
  | { ok: false; errors: { code: string; message: string }[] }

export interface CartItem {
  uid: string
  sku: string
  quantity: number
}

/**
 * Where a cart or an order came from, when it came through the tracked link of an approved clip (`/c/<code>`): the code, the clip and, for a
 * participant's own link, the fan. First-party and in the record itself; the link carries no data about a person.
 */
export interface Attribution {
  code: string
  clip_id: string
  fan_id: string | null
  /** When the cart took it (the first thing put in the cart after the link was opened). */
  at: string
  /** The random session of the browser that opened the link: the funnel counts sessions, so a repeat visitor is one. Absent on records made before it was kept. */
  session?: string
}

export interface Cart {
  id: string
  email: string | null
  items: CartItem[]
  applied_coupons: string[]
  installments_count: number | null
  locked: boolean
  /** Set when the cart was turned into an order; makes placeOrder idempotent. */
  order_number: string | null
  /** Set once, when the first thing is added to the cart after a tracked link was opened. */
  attribution?: Attribution
}

export interface CartTotals {
  subtotal: Bani
  /** What the coupon takes off the subtotal; 0 without one. `grand_total` already has it taken off. */
  discount: Bani
  booking_fee: Bani
  platform_fee: Bani
  installment_fee: Bani
  grand_total: Bani
  total_quantity: number
}

export interface Order {
  order_number: string
  cart_id: string
  email: string
  items: Cart['items']
  totals: CartTotals
  coupon_owner: string | null
  /** The coupon code the order used (one per order), absent when it used none. */
  coupon_code?: string
  placed_at: string
  synthetic: true
  /** The tracked link this order came through, carried from the cart; absent for an order that did not come through one. */
  attribution?: Attribution
}

export interface Ticket {
  entity_id: number
  barcode: string
  order_increment_id: string
  customer_email: string
  name: string
  mapping_name: string
  status: 'valid'
  checkin_done: boolean
  checkin_deadline: string | null
  checkin_fee_amount: Bani
  allow_personalization: boolean
  personalize_deadline: string | null
  allow_checkin: boolean
  can_download: boolean
  available_upgrades: { to_mapping: string; to_product_name: string; upgrade_price: Bani }[]
  /** The day (`YYYY-MM-DD`) this one-day ticket is valid on when its owner moved it away from the product's day. */
  valid_day?: string
  /** Serial of the wristband tied to this ticket, when the demo has one. */
  wristband_serial?: string
  /** Set when the ticket came in at a gate of this app and has not gone out; the reader refuses a second entry meanwhile. Absent: it never went through the reader. */
  inside_since?: string | null
  last_gate?: string | null
  synthetic: true
}

export interface InstallmentPayment {
  payment_id: string
  installment_number: number
  amount: Bani
  due_date: string
  status: 'paid' | 'due' | 'overdue'
  paid_at: string | null
}

export interface InstallmentPlan {
  plan_id: string
  order_increment_id: string
  customer_email: string
  total_amount: Bani
  installments_count: number
  paid_count: number
  status: 'active' | 'completed' | 'cancelled'
  payments: InstallmentPayment[]
}

export interface SupportCase {
  id: string
  barcode: string
  question: string
  intent: string
  facts: { label: string; value: string; source: { document: string; sentence: string; note?: string } | { ticket_field: string } }[]
  status: 'open' | 'closed'
  reason: 'conflict' | 'no_rule' | 'needs_human'
  created_at: string
  closed_at: string | null
}

export interface JournalEvent {
  id: string
  /** Grows by one with every event, so a client can ask for „everything after N”. Events saved before this existed have none: their place in the journal stands in. */
  seq: number
  at: string
  type: string
  actor: string | null
  subject: string
  data: Record<string, unknown>
  synthetic: boolean
  /** The simulation run (the prepared hard evening) the line was written in, for the kinds of lines a simulation makes. The line stays in the journal; once that run has ended, the screens that say what happened leave it out (`operationalJournal`). */
  run?: string
}

export interface FanProfile {
  id: string
  email: string
  display_name: string
  city: string | null
  birth_year: number | null
  ticket_barcodes: string[]
  risk_score: number
  synthetic: boolean
}

export interface Rule {
  id: string
  key: string
  statement: string
  value: string
  valid_from: string | null
  valid_to: string | null
  document: string
  source_sentence: string
  confirmed_by: string | null
  /** SKUs the rule applies to. Absent or empty means all tickets. */
  applies_to_skus?: string[]
  /** The value the document gave, kept when an organiser changed `value`, so the source sentence is never quoted as if it said the new one. */
  original_value?: string
}

export interface Benefit {
  id: string
  name: string
  kind:
    | 'upgrade'
    | 'camping'
    | 'transport'
    | 'accommodation'
    | 'fast_lane'
    | 'backstage'
    | 'meet_artist'
    | 'vip_wristband'
    | 'credit'
    | 'merch'
  stock: number
  value: Bani | null
  conditions: string | null
  example: boolean
  /** Which shop offers it. Absent means the default shop, `bp`. */
  store_code?: string
}

/** An order as the ticketing platform told Scena about it (an `order_placed` event, then any `order_refunded`). The platform's own ids; the buyer is only an opaque hash. */
export interface PlatformOrder {
  kind: 'order'
  order_ref: string
  customer_ref: string
  /** Bani, as the platform sent it. */
  total: Bani
  coupon: string | null
  lines: { sku: string; qty: number }[]
  placed_at: string
  status: 'placed' | 'refunded'
  /** Bani given back so far. The order is `refunded` when it reaches the total. */
  refunded: Bani
  /** The producer that sent it: `demo-emitter` means the stand-in shop, anything else is a platform. */
  source: string
}

/** A ticket as the platform told Scena about it (`ticket_issued`, then any `ticket_updated`); `cancelled` once its order is fully refunded. */
export interface PlatformTicket {
  kind: 'ticket'
  ticket_ref: string
  order_ref: string
  sku: string
  /** The current holder: the buyer, or whoever it was transferred to. */
  customer_ref: string
  issued_at: string
  status: 'valid' | 'cancelled'
  personalized: boolean
  checked_in: boolean
  transferred: boolean
  source: string
}

export type PlatformRecord = PlatformOrder | PlatformTicket

/** One event of the ticketing contract that Scena took in: the append-only journal of what the platform sent. Never a person, never a payload. */
export interface PlatformJournalEntry {
  /** The event id the producer chose: the key of the entry, which is what makes a replay change nothing. */
  id: string
  source: string
  kind: string
  /** When it happened, as the producer said (UTC). */
  ts: string
  /** The order or ticket it is about. */
  ref: string
  /** When Scena took it in. */
  received_at: string
}

/** What Scena would ask the ticketing platform to do. Only the three the audit names; nothing else is ever an intent. */
export type OutboxIntentType = 'grant_ticket' | 'issue_coupon' | 'open_refund_case'

/**
 * One intention Scena wrote down for the platform, in the same job as the decision that made it. Nothing delivers it: there is no webhook and no call to
 * any outside system, so `delivery` is always `not_sent` today. It names the decision (`ref`), never a person, an address or a code a gate reads.
 */
export interface OutboxIntent {
  /** `<type>:<ref>`: one intention per decision, so a second press of the same decision writes nothing new. */
  id: string
  type: OutboxIntentType
  /** The decision that made it (a Frontrow request id). */
  ref: string
  /** What was decided, in one short word of the domain (the reward id). */
  detail: string
  created_at: string
  delivery: 'not_sent'
}

/**
 * A hand-off token that was used (`<issuer>:<jti>`), kept until the token could no longer be good, so it cannot be used twice. It holds no customer, address or code:
 * only the issuer, the token's own id and when the token expires. Written only by `domain/acces/handoff.ts`.
 */
export interface HandoffSeen {
  id: string
  exp: number
  seen_at: string
}
