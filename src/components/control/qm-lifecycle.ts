import type { DispatchRow } from '../../domain/teren/dispatch'
import type { Key, Params } from '../../lib/i18n'
import type { QmWire } from '../../lib/qm-client'

/**
 * The life of an order given through QM, as a short line of states: Propus, Aprobat (or the owner's direct order), Trimis, Confirmat de oameni,
 * Ajuns or Rezolvat. Every state is read from a record: the confirmation token (its own expiry), the outcome of the turn as the domain gave it,
 * the ids of the requests and decisions the turn wrote, and the live rows of those requests. Nothing here reads the words of the answer.
 */
export type StepId = 'proposed' | 'approved' | 'sent' | 'confirmed' | 'arrived'
export type StepState = 'done' | 'now' | 'todo' | 'failed' | 'cancelled'

export interface LifeStep {
  id: StepId
  state: StepState
  label: Key
  params?: Params
  /** How many of the answers counted here came from the clock and not from a phone: the line says „simulat”. */
  simulated?: { all: boolean; n: number }
  /** A domain sentence that explains the state (the reason of a refusal), in Romanian as the domain writes it. */
  why?: string
}

export interface Lifecycle {
  steps: LifeStep[]
  /** The decision the order was recorded under, with the place it is filed at. */
  decision: { id: string; work_point_id: string | null } | null
}

/** How the turn answered the „Confirmi?” of the turn before it. */
export interface Via {
  /** `yes` and `no`: the two buttons; `other`: anything typed or said instead. */
  answer: 'yes' | 'no' | 'other'
  /** The token was past its own expiry when the answer left. */
  expired: boolean
}

/** The expiry a confirmation token carries (ms since epoch), read from the token itself; null when it cannot be read. */
export function pendingExpiry(token: string | null | undefined): number | null {
  if (!token) return null
  const body = token.slice(0, Math.max(0, token.indexOf('.')))
  if (body === '') return null
  try {
    const b64 = body.replace(/-/g, '+').replace(/_/g, '/')
    const bytes = Uint8Array.from(atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4)), (c) => c.charCodeAt(0))
    const exp = (JSON.parse(new TextDecoder().decode(bytes)) as { exp?: unknown }).exp
    return typeof exp === 'number' && Number.isFinite(exp) ? exp : null
  } catch {
    return null
  }
}

const ACCEPTED: readonly DispatchRow['state'][] = ['primit', 'pe_drum', 'ajuns', 'incheiat']
const MISSED: readonly DispatchRow['state'][] = ['refuzat', 'fara_raspuns']

/** „1 om”, „3 oameni”, „20 de oameni”. */
const sentKey = (n: number): Key => (n === 1 ? 'life.sent.one' : n % 100 === 0 || n % 100 >= 20 ? 'life.sent.many' : 'life.sent.n')

export interface LifeInput {
  reply: Pick<QmWire, 'pending' | 'meta' | 'records'>
  via: Via | null
  /** The proposal on the screen is past the expiry its token carries. */
  pendingExpired: boolean
  /** The rows of the requests this turn made, as the room last saw each (a row that left the list keeps its last state). */
  rows: readonly DispatchRow[]
  /** The issue or the incident a row went for is closed. */
  resolved(row: DispatchRow): boolean
}

/** The state line of a reply, or null for a reply that is not about an order. Pure. */
export function lifecycleOf({ reply, via, pendingExpired, rows, resolved }: LifeInput): Lifecycle | null {
  const rec = reply.records ?? null
  const acted = reply.meta.outcomes.includes('acted')
  const refused = reply.meta.outcomes.includes('refused')
  const decision = rec?.decisions[0] ?? null

  // a heavy action waits for „Da”
  if (reply.pending) {
    return {
      decision: null,
      steps: [
        pendingExpired ? { id: 'proposed', state: 'failed', label: 'life.expired' } : { id: 'proposed', state: 'now', label: 'life.proposed.wait' },
        { id: 'approved', state: 'todo', label: 'life.approved.todo' },
        { id: 'sent', state: 'todo', label: 'life.sent' },
      ],
    }
  }

  const proposed: LifeStep = { id: 'proposed', state: 'done', label: 'life.proposed' }
  if (!acted) {
    const failed: LifeStep = { id: 'sent', state: 'failed', label: reply.meta.reason ? 'life.failed.why' : 'life.failed', ...(reply.meta.reason ? { why: reply.meta.reason } : {}) }
    if (via) {
      if (via.expired) return { decision: null, steps: [proposed, { id: 'approved', state: 'failed', label: 'life.expired' }] }
      if (via.answer === 'yes' && refused) return { decision: null, steps: [proposed, { id: 'approved', state: 'done', label: 'life.approved' }, failed] }
      // a „Da” that changed nothing (the confirmation was already used): said as it is, not as a success
      if (via.answer === 'yes') return { decision: null, steps: [proposed, { id: 'approved', state: 'failed', label: 'life.notRun' }] }
      return { decision: null, steps: [proposed, { id: 'approved', state: 'cancelled', label: 'life.cancelled' }] }
    }
    // an order that was refused outright; a question back or a plain answer has no state line
    return rec?.order && refused ? { decision: null, steps: [failed] } : null
  }
  if (!rec) return null

  const first: LifeStep[] = via ? [proposed, { id: 'approved', state: 'done', label: 'life.approved' }] : rec.direct ? [{ id: 'approved', state: 'done', label: 'life.direct' }] : []
  const total = rec.request_ids.length
  // an order with nobody to send (a lower volume, a request for stock): it was sent on, with its decision; what comes of it (an approval, a delivery) is not claimed here
  if (total === 0) return { decision, steps: [...first, { id: 'sent', state: 'done', label: 'life.sent' }] }

  const sent: LifeStep = { id: 'sent', state: 'done', label: sentKey(total), params: { n: total } }
  // the rows have not reached this screen yet: the two states to come are named and nothing is claimed
  if (rows.length === 0) return { decision, steps: [...first, sent, { id: 'confirmed', state: 'todo', label: 'life.confirmed.todo' }, { id: 'arrived', state: 'todo', label: 'life.arrived.todo' }] }

  const seen = rows.length
  const accepted = rows.filter((r) => ACCEPTED.includes(r.state))
  const missed = rows.filter((r) => MISSED.includes(r.state))
  const there = rows.filter((r) => r.state === 'ajuns' || r.state === 'incheiat')
  const sim = accepted.filter((r) => r.simulated).length
  const simulated = sim > 0 ? { simulated: { all: sim === accepted.length, n: sim } } : {}
  const confirmed: LifeStep =
    missed.length > 0
      ? { id: 'confirmed', state: 'failed', label: 'life.confirmed.missed', params: { n: accepted.length, total: seen, names: missed.map((r) => r.holder).join(', ') }, ...simulated, ...(missed.find((r) => r.reason)?.reason ? { why: missed.find((r) => r.reason)!.reason! } : {}) }
      : accepted.length === seen
        ? { id: 'confirmed', state: 'done', label: 'life.confirmed', params: { n: accepted.length, total: seen }, ...simulated }
        : { id: 'confirmed', state: 'now', label: 'life.confirmed.wait', params: { n: accepted.length, total: seen }, ...simulated }
  const closed = accepted.length > 0 && accepted.some(resolved)
  const arrived: LifeStep = closed
    ? { id: 'arrived', state: 'done', label: 'life.resolved' }
    : accepted.length === 0
      ? { id: 'arrived', state: 'todo', label: 'life.arrived.todo' }
      : there.length === accepted.length
        ? accepted.every((r) => r.state === 'incheiat')
          ? { id: 'arrived', state: 'done', label: 'life.ended' }
          : { id: 'arrived', state: 'done', label: 'life.arrived', params: { n: there.length, total: seen } }
        : { id: 'arrived', state: 'now', label: 'life.onway', params: { n: there.length, total: seen } }
  return { decision, steps: [...first, sent, confirmed, arrived] }
}

/** The rows of a set of request ids, newest state first from `live`, else the last state `known` kept. */
export function rowsOf(ids: readonly string[], live: readonly DispatchRow[], known: Readonly<Record<string, DispatchRow>>): DispatchRow[] {
  const byId = new Map(live.map((r) => [r.id, r]))
  return ids.map((id) => byId.get(id) ?? known[id]).filter((r): r is DispatchRow => !!r)
}
