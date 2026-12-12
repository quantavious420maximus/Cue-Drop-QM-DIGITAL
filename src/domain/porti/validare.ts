import { accreditationByCode, accreditationState, accreditationsOf } from '../acreditari/lookup'
import { knownZone } from '../acreditari/zones'
import type { BadgeKind, GateRefusal } from '../acreditari/types'
import { append } from '../journal'
import { oameniState, patchOameni, plain } from '../oameni/state'
import { ticketMayEnter } from './ticket-access'
import type { Store } from '../store'
import { ticketing } from '../platform'

/** What a reader sends: the scanned code, the gate it stands at, the zone it lets into (or out of), and the direction. */
export interface GateRequest {
  code: string
  gate: string
  /** A zone name without the `zona:` prefix: `perimetru`, `sector-1`, `vip-vest`. */
  zone: string
  dir: 'in' | 'out'
}

/**
 * The answer of the gate, one shape for every kind of code. A ticket and an accreditation are read by the same function, so the same gate, the same zone
 * and the same direction are checked first, and the answer is „permis” or a reason. The answer names ids and the kind of badge, never a person.
 */
export type GateVerdict =
  | { ok: true; kind: 'ticket'; barcode: string; gate: string; zone: string; dir: 'in' | 'out' }
  | { ok: true; kind: 'staff'; accreditation_id: string; type: BadgeKind; post_id: string; gate: string; zone: string; dir: 'in' | 'out' }
  | { ok: false; kind: 'ticket' | 'staff' | 'unknown'; reason: GateRefusal; accreditation_id: string | null; type: BadgeKind | null; /** The number of the ticket a ticket refusal is about, for the journal; null otherwise. */ ticket_id: number | null; gate: string; zone: string; dir: 'in' | 'out' }

const refuse = (req: GateRequest, kind: 'ticket' | 'staff' | 'unknown', reason: GateRefusal, acc: { id: string; type: BadgeKind } | null = null, ticketId: number | null = null): GateVerdict => ({
  ok: false,
  kind,
  reason,
  accreditation_id: acc?.id ?? null,
  type: acc?.type ?? null,
  ticket_id: ticketId,
  gate: req.gate,
  zone: req.zone,
  dir: req.dir,
})

/**
 * Reads a code at a gate. Pure: it changes nothing (the poll of a screen may call it); `applyScan` writes what the answer means.
 * The gate and the zone are checked before the code, so a wrong reader setting is never mistaken for a bad badge. A ticket must exist; on the way in it
 * must be allowed in the zone (a General Access ticket does not enter a VIP zone, see `ticketMayEnter`) and must not be inside already; on the way out it
 * must be inside. The entry state is kept on the demo ticket of this app only: the ticketing platform is not touched.
 * An accreditation is refused, in this order, when it is stopped, not yet valid, run out, not for this zone (on the way in) or already inside / not inside.
 */
export function validateAtGate(store: Store, req: GateRequest, now: Date): GateVerdict {
  const code = plain(req.code)
  if (store.workPoints.get(req.gate)?.kind !== 'poarta') return refuse(req, 'unknown', 'BAD_GATE')
  if (!knownZone(store, req.zone)) return refuse(req, 'unknown', 'BAD_ZONE')
  if (code === '') return refuse(req, 'unknown', 'UNKNOWN_CODE')
  const ticket = ticketing(store).ticket(code) ?? ticketing(store).ticket(code.toUpperCase())
  if (ticket) {
    // the zone is checked on the way in, before „already inside”, like for a badge; a ticket that is not inside cannot go out
    if (req.dir === 'in') {
      if (!ticketMayEnter(store, ticket.mapping_name, req.zone)) return refuse(req, 'ticket', 'ZONE_NOT_ALLOWED', null, ticket.entity_id)
      if (ticket.inside_since) return refuse(req, 'ticket', 'ALREADY_INSIDE', null, ticket.entity_id)
    } else if (!ticket.inside_since) return refuse(req, 'ticket', 'NOT_INSIDE', null, ticket.entity_id)
    return { ok: true, kind: 'ticket', barcode: ticket.barcode, gate: req.gate, zone: req.zone, dir: req.dir }
  }
  const a = accreditationByCode(store, code)
  if (!a) return refuse(req, 'unknown', 'UNKNOWN_CODE')
  const id = { id: a.id, type: a.type }
  const state = accreditationState(a, now)
  if (state === 'retrasa') return refuse(req, 'staff', 'REVOKED', id)
  // the person's own standing counts too: a badge whose person lost the access or the post is not read as valid even if the list still says so
  // a demo badge of a Frontrow reward has no person or post of Scena: only its own stopping counts (read above)
  const person = oameniState(store).people.find((p) => p.id === a.person_id)
  if (!a.frontrow && (!person || person.revoked_at !== null || person.post_id !== a.post_id)) return refuse(req, 'staff', 'REVOKED', id)
  if (state === 'inca_nevalabila') return refuse(req, 'staff', 'NOT_YET_VALID', id)
  if (state === 'expirata') return refuse(req, 'staff', 'EXPIRED', id)
  if (req.dir === 'in') {
    if (!a.zones.includes(req.zone)) return refuse(req, 'staff', 'ZONE_NOT_ALLOWED', id)
    if (a.inside_since !== null) return refuse(req, 'staff', 'ALREADY_INSIDE', id)
  } else if (a.inside_since === null) return refuse(req, 'staff', 'NOT_INSIDE', id)
  return { ok: true, kind: 'staff', accreditation_id: a.id, type: a.type, post_id: a.post_id, gate: req.gate, zone: req.zone, dir: req.dir }
}

/**
 * Writes what a verdict means: for a good staff scan, the badge goes inside or outside; every staff scan, good or refused, is told in the journal
 * with ids only (the code and the name are never written). A good ticket scan marks the ticket inside or outside (the entry itself lives in the events);
 * a refused ticket scan is told in the journal with the ticket's number, never its code. Unknown codes leave nothing here.
 */
export function applyScan(store: Store, verdict: GateVerdict, now: Date): void {
  if (verdict.kind === 'unknown' && !verdict.ok) return
  if (verdict.kind === 'ticket') {
    if (verdict.ok) {
      const t = ticketing(store).ticket(verdict.barcode)
      if (t) store.tickets.set(t.barcode, { ...t, inside_since: verdict.dir === 'in' ? now.toISOString() : null, last_gate: verdict.gate })
      return
    }
    if (verdict.ticket_id !== null) append(store, { type: 'bilete.refused', actor: null, subject: `ticket:${verdict.ticket_id}`, data: { ticket_id: verdict.ticket_id, reason: verdict.reason, gate: verdict.gate, zone: verdict.zone, dir: verdict.dir }, synthetic: true }, now)
    return
  }
  const state = oameniState(store)
  const id = verdict.ok ? verdict.accreditation_id : verdict.accreditation_id
  if (verdict.ok && verdict.kind === 'staff') {
    const inside = verdict.dir === 'in' ? now.toISOString() : null
    patchOameni(store, { accreditations: accreditationsOf(state).map((a) => (a.id === verdict.accreditation_id ? { ...a, inside_since: inside, last_gate: verdict.gate } : a)) })
    append(store, { type: verdict.dir === 'in' ? 'acreditari.entry' : 'acreditari.exit', actor: null, subject: `accreditation:${verdict.accreditation_id}`, data: { accreditation_id: verdict.accreditation_id, gate: verdict.gate, zone: verdict.zone, dir: verdict.dir }, synthetic: true }, now)
    return
  }
  if (!verdict.ok && id) append(store, { type: 'acreditari.refused', actor: null, subject: `accreditation:${id}`, data: { accreditation_id: id, reason: verdict.reason, gate: verdict.gate, zone: verdict.zone, dir: verdict.dir }, synthetic: true }, now)
}
