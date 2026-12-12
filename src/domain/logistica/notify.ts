import { append } from '../journal'
import type { Store } from '../store'
import type { Notification, Result } from './types'

/** The notices on one ticket, unread first, newest first. */
export function notificationsFor(store: Store, barcode: string): Notification[] {
  return [...store.notifications.values()]
    .filter((n) => n.barcode === barcode)
    .sort((a, b) => Number(a.read) - Number(b.read) || b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id))
}

export function markRead(store: Store, id: string, now: Date): Result<Notification> {
  const found = store.notifications.get(id)
  if (!found) return { ok: false, errors: [{ code: 'NOTIFICATION_NOT_FOUND', message: `Anunțul ${id} nu există.` }] }
  if (found.read) return { ok: true, value: found }
  const read: Notification = { ...found, read: true }
  store.notifications.set(id, read)
  append(store, { type: 'notification.read', actor: found.fan_id, subject: `ticket:${found.barcode}`, data: { id }, synthetic: true }, now)
  return { ok: true, value: read }
}

export interface SentNotice {
  slot_id: string
  act: string
  from: string
  to: string
  fans: number
  tickets: number
  at: string
}

/** The `support.notice` events, newest first: what the Suport console shows as „N fani anunțați”. */
export function sentNotices(store: Store): SentNotice[] {
  return store.journal
    .all()
    .filter((e) => e.type === 'support.notice')
    .map((e) => ({ slot_id: e.subject.replace(/^slot:/, ''), act: String(e.data.act), from: String(e.data.from), to: String(e.data.to), fans: Number(e.data.fans), tickets: Number(e.data.tickets), at: e.at }))
    .sort((a, b) => b.at.localeCompare(a.at))
}
