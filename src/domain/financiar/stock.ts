import { append } from '../journal'
import { deciderAbove } from '../control/chain'
import { controlState } from '../control/state'
import { telemetryAt } from '../control/telemetry'
import type { Store } from '../store'
import { decide, proposeDecision, sourceWords } from '../structura/decisions'
import { findPost } from '../structura/roles'
import type { Post } from '../structura/types'
import { productsOf, unitsOf, type StockKind, type UnitDef } from './stock-profile'
import type { RestockRequest, Result, StockMove } from './types'

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

const MIN = 60_000
/** How long a delivery takes from the approval, in minutes. */
export const DELIVERY_MINUTES = 30

export interface StockRow {
  sku: string
  name: string
  unit: string
  /** Units on the shelf now. */
  qty: number
  capacity: number
  threshold: number
  /** 0 to 1. */
  level: number
  low: boolean
  /** Units going out per hour at the pace of now, from the crowd around the place. */
  per_hour: number
  /** At that pace, null when nothing goes. */
  minutes_left: number | null
}

export interface PlaceStock {
  work_point_id: string
  name: string
  kind: StockKind
  /** The place as a whole, 0 to 1: the number Event Control shows for it, worked out from `rows`. */
  level: number
  rows: StockRow[]
  units: UnitDef[]
  low: number
  requests: RestockRequest[]
}

const isStockKind = (kind: string | undefined): kind is StockKind => kind === 'bar' || kind === 'stand'

/**
 * The stock of bars and stands at a moment, product by product, worked out by the same pass that gives Event Control its numbers, so the
 * level of a place is the level of its products and there is no second figure. Reads, never writes.
 */
export function stockAt(store: Store, now: Date, only?: ReadonlySet<string>): PlaceStock[] {
  const t = telemetryAt(store, now)
  const seed = controlState(store).seed
  const out: PlaceStock[] = []
  for (const tp of [...t.bars, ...t.stands]) {
    if (only && !only.has(tp.id)) continue
    const point = store.workPoints.get(tp.id)
    if (!point || !isStockKind(point.kind)) continue
    const products = productsOf(point.id, point.kind, seed)
    const rows = products.map((p, k): StockRow => {
      const line = tp.lines[k]
      const rate = line.rate
      return {
        sku: p.sku,
        name: p.name,
        unit: p.unit,
        qty: Math.round(line.level * p.capacity),
        capacity: p.capacity,
        threshold: p.threshold,
        level: line.level,
        low: Math.round(line.level * p.capacity) <= p.threshold,
        per_hour: Math.round(rate * 60 * p.capacity),
        minutes_left: rate > 1e-9 && line.level > 0 ? Math.min(999, Math.round(line.level / rate)) : line.level > 0 ? null : 0,
      }
    })
    out.push({
      work_point_id: point.id,
      name: point.display_name,
      kind: point.kind,
      level: tp.stock,
      rows,
      units: unitsOf(point.id, point.kind),
      low: rows.filter((r) => r.low).length,
      requests: [...store.stockRequests.values()].filter((r) => r.work_point_id === point.id).sort((a, b) => b.requested_at.localeCompare(a.requested_at)),
    })
  }
  return out.sort((a, b) => a.work_point_id.localeCompare(b.work_point_id, 'en', { numeric: true }))
}

/** The post that asks for stock at a place (the supplier of bars or of the food stands), and the post above it that decides. */
export function restockPosts(store: Store, workPointId: string): { requester: Post | null; decider: Post | null } {
  const kind = store.workPoints.get(workPointId)?.kind
  const requester = findPost(store, kind === 'stand' ? 'Coordonator comercianți food' : 'Coordonator aprovizionare baruri')
  return { requester, decider: requester ? deciderAbove(store, requester, false) : null }
}

const nextId = (store: Store, counter: string, prefix: string): string => {
  const n = (store.counters.get(counter) ?? 0) + 1
  store.counters.set(counter, n)
  return `${prefix}-${String(n).padStart(4, '0')}`
}

export interface RestockInput {
  work_point_id: string
  lines: { sku: string; qty: number }[]
  requested_by_post_id: string
}

/**
 * Asks for more stock at a bar or a stand. The request is a proposal in the decision registry (who asked, where, what, why) that somebody
 * above the one who asked decides; nothing is delivered before that. A line names a product of the place and a whole number of units.
 */
export function requestRestock(store: Store, input: RestockInput, now: Date): Result<RestockRequest> {
  const point = store.workPoints.get(input.work_point_id)
  if (!point || !isStockKind(point.kind)) return fail('NOT_A_STOCK_PLACE', 'Stocul se ține doar la baruri și la standuri.')
  if (!store.posts.has(input.requested_by_post_id)) return fail('POST_NOT_FOUND', `Postul ${input.requested_by_post_id} nu există.`)
  const products = productsOf(point.id, point.kind, controlState(store).seed)
  const lines = input.lines.filter((l) => l.qty > 0)
  if (lines.length === 0) return fail('NO_LINES', 'Alege cel puțin un produs și o cantitate.')
  for (const l of lines) {
    const p = products.find((x) => x.sku === l.sku)
    if (!p) return fail('UNKNOWN_PRODUCT', `„${l.sku}” nu se vinde la ${point.display_name}.`)
    if (!Number.isInteger(l.qty) || l.qty > p.capacity) return fail('BAD_QUANTITY', `Cantitatea pentru ${p.name} trebuie să fie un număr întreg până la ${p.capacity}.`)
  }
  const text = lines.map((l) => `${l.qty} ${products.find((p) => p.sku === l.sku)?.unit} ${products.find((p) => p.sku === l.sku)?.name}`).join(', ')
  const proposal = proposeDecision(
    store,
    {
      what: `Reaprovizionare la ${point.display_name}: ${text}`,
      where_work_point_id: point.id,
      proposed_by_post_id: input.requested_by_post_id,
      based_on: `Stocul locului, produs cu produs (${sourceWords(store)}).`,
      options: [
        { label: 'Aprobă livrarea', consequence: `Marfa ajunge în aproximativ ${DELIVERY_MINUTES} de minute.` },
        { label: 'Refuză cererea', consequence: 'Stocul rămâne cum e.' },
      ],
    },
    now,
  )
  if (!proposal.ok) return proposal
  const request: RestockRequest = {
    id: nextId(store, 'stock_request_seq', 'cerere'),
    work_point_id: point.id,
    lines: lines.map((l) => ({ sku: l.sku, qty: l.qty })),
    requested_by_post_id: input.requested_by_post_id,
    requested_at: now.toISOString(),
    status: 'ceruta',
    decision_id: proposal.value.id,
    decided_by_post_id: null,
    decided_at: null,
    delivery_at: null,
  }
  store.stockRequests.set(request.id, request)
  append(store, { type: 'financiar.restock_requested', actor: input.requested_by_post_id, subject: `request:${request.id}`, data: { request_id: request.id, decision_id: proposal.value.id, work_point_id: point.id, work_point_ids: [point.id] }, synthetic: true }, now)
  return { ok: true, value: request }
}

/**
 * Decides a request. Approving writes one delivery per line that lands `DELIVERY_MINUTES` later (the telemetry adds it when the moment passes);
 * refusing writes nothing. Who may decide is the rule of the registry: a post above the one who asked, never the same one.
 */
export function decideRestock(store: Store, requestId: string, input: { approve: boolean; decided_by_post_id: string; why?: string }, now: Date): Result<RestockRequest> {
  const request = store.stockRequests.get(requestId)
  if (!request) return fail('REQUEST_NOT_FOUND', 'Cererea nu există.')
  if (request.status !== 'ceruta') return fail('ALREADY_DECIDED', 'Cererea are deja o decizie.')
  const label = input.approve ? 'Aprobă livrarea' : 'Refuză cererea'
  const decided = decide(store, request.decision_id, { decided_by_post_id: input.decided_by_post_id, chosen: label, why: input.why?.trim() || (input.approve ? 'Stocul trebuie refăcut.' : 'Nu e nevoie acum.'), changed: input.approve ? 'o livrare e pe drum' : 'nimic' }, now)
  if (!decided.ok) return decided
  const delivery_at = input.approve ? new Date(now.getTime() + DELIVERY_MINUTES * MIN).toISOString() : null
  if (delivery_at) {
    for (const l of request.lines) {
      const move: StockMove = { id: nextId(store, 'stock_move_seq', 'miscare'), work_point_id: request.work_point_id, sku: l.sku, at: delivery_at, qty: l.qty, kind: 'livrare', request_id: request.id, by_post_id: input.decided_by_post_id }
      store.stockMoves.set(move.id, move)
    }
  }
  const next: RestockRequest = { ...request, status: input.approve ? 'aprobata' : 'refuzata', decided_by_post_id: input.decided_by_post_id, decided_at: now.toISOString(), delivery_at }
  store.stockRequests.set(request.id, next)
  append(store, { type: 'financiar.restock_decided', actor: input.decided_by_post_id, subject: `request:${request.id}`, data: { request_id: request.id, decision_id: request.decision_id, approved: input.approve, work_point_id: request.work_point_id, work_point_ids: [request.work_point_id] }, synthetic: true }, now)
  return { ok: true, value: next }
}

/** A correction or a loss at one place and product (a case broken, a count that came out different). Adds a movement; the telemetry applies it from `at`. */
export function recordStockMove(store: Store, input: { work_point_id: string; sku: string; qty: number; kind: 'corectie' | 'pierdere'; by_post_id: string }, now: Date): Result<StockMove> {
  const point = store.workPoints.get(input.work_point_id)
  if (!point || !isStockKind(point.kind)) return fail('NOT_A_STOCK_PLACE', 'Stocul se ține doar la baruri și la standuri.')
  if (!store.posts.has(input.by_post_id)) return fail('POST_NOT_FOUND', `Postul ${input.by_post_id} nu există.`)
  if (!productsOf(point.id, point.kind, controlState(store).seed).some((p) => p.sku === input.sku)) return fail('UNKNOWN_PRODUCT', `„${input.sku}” nu se vinde la ${point.display_name}.`)
  if (!Number.isInteger(input.qty) || input.qty === 0) return fail('BAD_QUANTITY', 'Cantitatea trebuie să fie un număr întreg diferit de zero.')
  const move: StockMove = { id: nextId(store, 'stock_move_seq', 'miscare'), work_point_id: point.id, sku: input.sku, at: now.toISOString(), qty: input.kind === 'pierdere' ? -Math.abs(input.qty) : input.qty, kind: input.kind, request_id: null, by_post_id: input.by_post_id }
  store.stockMoves.set(move.id, move)
  append(store, { type: 'financiar.stock_move', actor: input.by_post_id, subject: `move:${move.id}`, data: { move_id: move.id, work_point_id: point.id, work_point_ids: [point.id], kind: input.kind }, synthetic: true }, now)
  return { ok: true, value: move }
}
