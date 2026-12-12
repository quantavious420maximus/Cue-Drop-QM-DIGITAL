import { append } from '../journal'
import { getFan } from '../spine/fans'
import type { Store } from '../store'
import type { Ticket } from '../types'
import { eventDays, listSlots, overlaps } from './program'
import { dayOf, parseLocal, shiftLocal, showSlotTime } from './time'
import type { Impact, Notification, Result, Slot } from './types'
import { ticketing } from '../platform'

type Err = { code: string; message: string }
const fail = <T>(...errors: Err[]): Result<T> => ({ ok: false, errors })

/** The day a one-day ticket is valid on: the one its owner chose, or the product's. Null for a ticket that is not a one-day one. */
export function ticketDay(store: Store, t: Ticket): string | null {
  const p = ticketing(store).product(t.mapping_name)
  if (!p || p.nr_of_days !== 1) return null
  return t.valid_day ?? p.access_right_date_start
}

/** Tickets valid for that one day only. */
export function dayTickets(store: Store, day: string): Ticket[] {
  return ticketing(store).tickets().filter((t) => ticketDay(store, t) === day).sort((a, b) => a.entity_id - b.entity_id)
}

/** What a move to `newStartsAt` would touch, or why it cannot happen. Nothing is written. */
export function previewMove(store: Store, slotId: string, newStartsAt: string): Result<Impact> {
  const slot = store.slots.get(slotId)
  if (!slot) return fail({ code: 'SLOT_NOT_FOUND', message: `Slotul ${slotId} nu există.` })
  const to = parseLocal(newStartsAt)
  const from = parseLocal(slot.starts_at)
  if (to === null || from === null) return fail({ code: 'BAD_TIME', message: 'Scrie noua oră ca zi și oră reale, de exemplu 2027-07-08T22:30.' })
  const shift = to - from
  if (shift === 0) return fail({ code: 'NO_CHANGE', message: 'Noua oră este aceeași cu cea de acum.' })

  const moved: Slot = { ...slot, starts_at: shiftLocal(slot.starts_at, shift), ends_at: shiftLocal(slot.ends_at, shift) }
  moved.day = dayOf(moved.starts_at)
  const days = eventDays(store)
  if (days && (moved.starts_at < `${days.first}T00:00` || dayOf(moved.ends_at) > days.last || moved.day > days.last)) {
    return fail({ code: 'OUTSIDE_EVENT_DAYS', message: `Concertul ar ieși din zilele evenimentului, care sunt de la ${days.first} la ${days.last}.` })
  }
  const clash = listSlots(store).find((s) => s.id !== slot.id && overlaps(s, moved))
  if (clash) return fail({ code: 'SLOT_OVERLAP', message: `Noua oră se suprapune pe scena ${slot.stage} cu „${clash.act}” (${showSlotTime(clash.starts_at)} până la ${showSlotTime(clash.ends_at)}).` })

  const tickets = dayTickets(store, slot.day)
  return {
    ok: true,
    value: {
      slot,
      shift_minutes: shift,
      transports: [...store.transports.values()].filter((t) => t.serves_slot_id === slot.id),
      tasks: [...store.tasks.values()].filter((t) => t.source.slot_id === slot.id && t.status === 'de_facut'),
      day_tickets: tickets.length,
      fans: [...new Set(tickets.map((t) => t.customer_email))].sort(),
      materials: [...store.campaigns.values()].flatMap((c) => c.materials.filter((m) => m.slot_id === slot.id).map((m) => m.title)),
    },
  }
}

/** The message a fan reads. It says what moved and when, and nothing about money. */
export function noticeText(slot: Slot, oldStart: string, newStart: string): string {
  return `Programul s-a schimbat: „${slot.act}”, de pe scena ${slot.stage}, nu mai începe pe ${showSlotTime(oldStart)}, ci pe ${showSlotTime(newStart)}. Pentru întrebări despre bilet, scrie-ne la Suport.`
}

export interface MoveResult {
  slot: Slot
  impact: Impact
  notifications: Notification[]
  fans_notified: number
}

/** Moves the slot, shifts the transports and tasks that hang on it, and tells the owners of the one-day tickets. */
export function applyMove(store: Store, slotId: string, newStartsAt: string, by: string, now: Date, opts: { notify?: boolean } = {}): Result<MoveResult> {
  const preview = previewMove(store, slotId, newStartsAt)
  if (!preview.ok) return preview
  const impact = preview.value
  const old = impact.slot
  const shift = impact.shift_minutes
  const slot: Slot = { ...old, starts_at: shiftLocal(old.starts_at, shift), ends_at: shiftLocal(old.ends_at, shift) }
  slot.day = dayOf(slot.starts_at)
  slot.change = { kind: 'mutat', at: now.toISOString(), from_starts_at: old.change?.from_starts_at ?? old.starts_at }
  store.slots.set(slot.id, slot)
  for (const t of impact.transports) store.transports.set(t.id, { ...t, departs_at: shiftLocal(t.departs_at, shift) })
  for (const t of impact.tasks) store.tasks.set(t.id, { ...t, due_at: shiftLocal(t.due_at, shift) })

  const tickets = opts.notify === false ? [] : dayTickets(store, old.day)
  const text = noticeText(slot, old.starts_at, slot.starts_at)
  const notifications: Notification[] = tickets.map((t) => ({
    id: `notification:${crypto.randomUUID()}`,
    fan_id: getFan(store, t.customer_email)?.id ?? t.customer_email,
    barcode: t.barcode,
    text,
    created_at: now.toISOString(),
    read: false,
  }))
  for (const n of notifications) store.notifications.set(n.id, n)

  const fans_notified = new Set(notifications.map((n) => n.fan_id)).size
  append(
    store,
    { type: 'slot.moved', actor: by, subject: `slot:${slot.id}`, data: { act: slot.act, from: old.starts_at, to: slot.starts_at, shift_minutes: shift, transports: impact.transports.length, tasks: impact.tasks.length, tickets: dayTickets(store, old.day).length, materials: impact.materials.length }, synthetic: true },
    now,
  )
  if (notifications.length > 0) {
    append(store, { type: 'support.notice', actor: by, subject: `slot:${slot.id}`, data: { act: slot.act, from: old.starts_at, to: slot.starts_at, fans: fans_notified, tickets: notifications.length }, synthetic: true }, now)
  }
  return { ok: true, value: { slot, impact, notifications, fans_notified } }
}
