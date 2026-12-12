import { isRole } from '../acces/roles'
import { headSeq, seqOf } from '../journal'
import type { Store } from '../store'
import { eventWorkPointId, eventWorkPointIds } from '../structura/where'
import { showEvent } from './format'
import type { LiveResult } from './types'

/** More than this many notifications in one poll are not worth reading: the newest are kept. */
export const MAX_LIVE_EVENTS = 20

/**
 * What happened after `seq` that matters to `role`, oldest first, with the journal's newest `seq`.
 * A `seq` below 0 only asks where the journal is now. A `seq` ahead of the journal means it was emptied (a reset):
 * the answer has no events and says the page should read again. `subject` is a barcode for a client, an act's id for an artist.
 */
export function liveSince(store: Store, seq: number, role: string, subject?: string): LiveResult {
  const head = headSeq(store)
  if (!isRole(role) || !Number.isFinite(seq) || seq < 0) return { seq: head, events: [], changed: false }
  if (seq > head) return { seq: head, events: [], changed: true }
  const all = store.journal.all()
  const found: LiveResult['events'] = []
  let changed = false
  for (let i = all.length - 1; i >= 0; i--) {
    const e = all[i]
    const at = seqOf(e, i)
    if (at <= seq) break
    const shown = showEvent(store, e, role, subject)
    if (shown === null) continue
    changed = true
    if (shown !== 'quiet') {
      // only the organiser has the map, so only its events say which work point they are about
      const place = role === 'organizator' ? eventWorkPointId(store, e) : null
      const places = role === 'organizator' ? eventWorkPointIds(store, e) : []
      found.push({ seq: at, at: e.at, type: e.type, ...shown, ...(place ? { work_point_id: place } : {}), ...(places.length > 1 ? { work_point_ids: places } : {}) })
    }
  }
  return { seq: head, events: found.reverse().slice(-MAX_LIVE_EVENTS), changed }
}

/** The journal's newest `seq`: what a page passes to the client so the first poll starts from what the page already shows. */
export { headSeq as liveHead }
