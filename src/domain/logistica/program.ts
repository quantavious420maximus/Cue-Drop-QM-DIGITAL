import type { Store } from '../store'
import { dayOf, parseLocal } from './time'
import type { Result, Slot, Supplier, Task, Transport } from './types'

type Err = { code: string; message: string }
const fail = <T>(...errors: Err[]): Result<T> => ({ ok: false, errors })

export const listSlots = (store: Store): Slot[] => [...store.slots.values()].sort((a, b) => a.starts_at.localeCompare(b.starts_at) || a.stage.localeCompare(b.stage))
export const listSuppliers = (store: Store): Supplier[] => [...store.suppliers.values()]
export const listTransports = (store: Store): Transport[] => [...store.transports.values()].sort((a, b) => a.departs_at.localeCompare(b.departs_at))
export const listTasks = (store: Store): Task[] => [...store.tasks.values()].sort((a, b) => a.due_at.localeCompare(b.due_at) || a.id.localeCompare(b.id))

/** Two slots on one stage that share any minute. Touching ends are fine. */
export function overlaps(a: Pick<Slot, 'stage' | 'starts_at' | 'ends_at' | 'change'>, b: Pick<Slot, 'stage' | 'starts_at' | 'ends_at' | 'change'>): boolean {
  if (a.change?.kind === 'anulat' || b.change?.kind === 'anulat') return false // a cancelled concert leaves its place free
  return a.stage === b.stage && a.starts_at < b.ends_at && b.starts_at < a.ends_at
}

/** First and last day of the programme, or null when it is empty. */
export function eventDays(store: Store): { first: string; last: string } | null {
  const slots = listSlots(store)
  if (slots.length === 0) return null
  return { first: slots[0].day, last: slots.reduce((m, s) => (s.day > m ? s.day : m), slots[0].day) }
}

/** The first slot of the programme, as a local time. */
export const eventStart = (store: Store): string | null => listSlots(store)[0]?.starts_at ?? null

export function addSlot(store: Store, slot: Slot): Result<Slot> {
  const start = parseLocal(slot.starts_at)
  const end = parseLocal(slot.ends_at)
  if (start === null || end === null || end <= start) return fail({ code: 'BAD_TIME', message: 'Ora de început și cea de sfârșit trebuie să fie ore reale, în această ordine.' })
  const next: Slot = { ...slot, day: dayOf(slot.starts_at) }
  const clash = [...store.slots.values()].find((s) => s.id !== next.id && overlaps(s, next))
  if (clash) return fail({ code: 'SLOT_OVERLAP', message: `„${next.act}” se suprapune pe scena ${next.stage} cu „${clash.act}”.` })
  store.slots.set(next.id, next)
  return { ok: true, value: next }
}

export function addSupplier(store: Store, supplier: Supplier): Supplier {
  store.suppliers.set(supplier.id, supplier)
  return supplier
}

export function addTransport(store: Store, transport: Transport): Transport {
  store.transports.set(transport.id, transport)
  return transport
}
