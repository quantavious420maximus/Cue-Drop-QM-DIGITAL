import { actsOf, actSlug } from '../logistica/acts'
import { impactSentence } from '../logistica/impact-text'
import { dayTickets, previewMove } from '../logistica/move'
import { listSlots } from '../logistica/program'
import { dayOf, parseLocal, shiftLocal, showSlotTime } from '../logistica/time'
import type { Impact, Slot } from '../logistica/types'
import type { Store } from '../store'
import { getReport } from './report'
import { minutesText, type OptionKind } from './types'

export interface IncidentOption {
  /** Stable for the same choice: `muta:120`, `liber:2027-07-09T21:30`, `inlocuieste:<act>`, `anuleaza`. */
  id: string
  kind: OptionKind
  label: string
  slot_id: string
  new_starts_at: string | null
  replacement: { slug: string; name: string } | null
  impact: Impact
  /** The impact in plain words. */
  sentence: string
}

const STEP = 5
const MAX_EXTRA = 720

/** What a change that moves nothing in time still touches: the slot's transports, open tasks, one-day tickets and campaign materials. */
export function staticImpact(store: Store, slot: Slot): Impact {
  const tickets = dayTickets(store, slot.day)
  return {
    slot,
    shift_minutes: 0,
    transports: [...store.transports.values()].filter((t) => t.serves_slot_id === slot.id),
    tasks: [...store.tasks.values()].filter((t) => t.source.slot_id === slot.id && t.status === 'de_facut'),
    day_tickets: tickets.length,
    fans: [...new Set(tickets.map((t) => t.customer_email))].sort(),
    materials: [...store.campaigns.values()].flatMap((c) => c.materials.filter((m) => m.slot_id === slot.id).map((m) => m.title)),
  }
}

const make = (o: Omit<IncidentOption, 'sentence'>): IncidentOption => ({ ...o, sentence: impactSentence(o.impact) })

function delayOptions(store: Store, slot: Slot, minutes: number): IncidentOption[] {
  const tryShift = (extra: number): Impact | null => {
    const r = previewMove(store, slot.id, shiftLocal(slot.starts_at, extra))
    return r.ok ? r.value : null
  }
  const asked = tryShift(minutes)
  if (asked) return [make({ id: `muta:${minutes}`, kind: 'muta', label: `Mută cu ${minutesText(minutes)}`, slot_id: slot.id, new_starts_at: shiftLocal(slot.starts_at, minutes), replacement: null, impact: asked })]
  // it would overlap (or leave the festival): the nearest later time that is free
  for (let extra = minutes + STEP; extra <= MAX_EXTRA; extra += STEP) {
    const found = tryShift(extra)
    if (found) return [make({ id: `muta:${extra}`, kind: 'muta', label: `Mută cu ${minutesText(extra)}, cel mai apropiat interval liber (cu ${minutesText(minutes)} s-ar suprapune)`, slot_id: slot.id, new_starts_at: shiftLocal(slot.starts_at, extra), replacement: null, impact: found })]
  }
  return []
}

/** Up to two free intervals on other days, nearest day first, as close to the same hour as the stage allows. */
function freeIntervals(store: Store, slot: Slot): IncidentOption[] {
  const minuteOfDay = (local: string) => (parseLocal(local) as number) % 1440
  const slots = listSlots(store)
  const days = [...new Set(slots.map((s) => s.day))].filter((d) => d !== slot.day)
  const gap = (d: string) => Math.abs((parseLocal(`${d}T00:00`) as number) - (parseLocal(`${slot.day}T00:00`) as number))
  days.sort((a, b) => gap(a) - gap(b) || a.localeCompare(b))
  const length = (parseLocal(slot.ends_at) as number) - (parseLocal(slot.starts_at) as number)
  const out: IncidentOption[] = []
  for (const day of days) {
    if (out.length === 2) break
    const midnight = parseLocal(`${day}T00:00`) as number
    // every half hour from noon to 23:30, the ones nearest the original hour first
    const starts = Array.from({ length: 24 }, (_, i) => 12 * 60 + i * 30).sort((a, b) => Math.abs(a - minuteOfDay(slot.starts_at)) - Math.abs(b - minuteOfDay(slot.starts_at)) || a - b)
    for (const minute of starts) {
      const start = new Date((midnight + minute) * 60_000).toISOString().slice(0, 16)
      if (dayOf(shiftLocal(start, length)) !== day) continue
      const r = previewMove(store, slot.id, start)
      if (!r.ok) continue
      out.push(make({ id: `liber:${start}`, kind: 'alt_interval', label: `Mută în alt interval liber: ${showSlotTime(start)}, ${slot.stage}`, slot_id: slot.id, new_starts_at: start, replacement: null, impact: r.value }))
      break
    }
  }
  return out
}

/** Up to two acts with nothing else that day. */
function replacements(store: Store, slot: Slot): IncidentOption[] {
  const busy = new Set(listSlots(store).filter((s) => s.day === slot.day && s.change?.kind !== 'anulat').map((s) => actSlug(s.act)))
  return actsOf(store)
    .filter((a) => a.slug !== actSlug(slot.act) && !busy.has(a.slug))
    .slice(0, 2)
    .map((a) => make({ id: `inlocuieste:${a.slug}`, kind: 'inlocuieste', label: `Înlocuiește cu ${a.name}`, slot_id: slot.id, new_starts_at: null, replacement: a, impact: staticImpact(store, slot) }))
}

/**
 * The choices the organiser has for a report, each with what it would touch (worked out by Logistică, nothing is written).
 * A delay: the move it asks for, or the nearest free time when that would overlap. A cancellation: up to two free intervals on
 * other days, up to two acts with a free evening, and cancelling for good. A report that has an answer already has none.
 */
export function incidentOptions(store: Store, reportId: string, now: Date): IncidentOption[] {
  void now
  const report = getReport(store, reportId)
  const slot = report ? store.slots.get(report.slot_id) : undefined
  if (!report || !slot || report.status !== 'nou') return []
  const cancel = make({ id: 'anuleaza', kind: 'anuleaza', label: 'Anulează concertul', slot_id: slot.id, new_starts_at: null, replacement: null, impact: staticImpact(store, slot) })
  if (report.kind === 'intarziere') {
    const moves = delayOptions(store, slot, report.minutes ?? 0)
    return moves.length > 0 ? moves : [cancel]
  }
  return [...freeIntervals(store, slot), ...replacements(store, slot), cancel]
}
