import type { Store } from '../store'

export interface DayCounters {
  /** Tickets issued today. */
  tickets_sold: number
  /** Questions asked in „Biletul meu” today. */
  questions: number
  /** Offers a fan accepted today. */
  offers_accepted: number
  /** Different clips that were read today (a clip read twice counts once). */
  clips_read: number
}

/** Counted from the journal, for the calendar day (UTC) of `now`. Nothing is estimated. */
export function countersToday(store: Store, now: Date): DayCounters {
  const day = now.toISOString().slice(0, 10)
  const read = new Set<string>()
  const out: DayCounters = { tickets_sold: 0, questions: 0, offers_accepted: 0, clips_read: 0 }
  for (const e of store.journal.all()) {
    if (e.at.slice(0, 10) !== day || e.at > now.toISOString()) continue
    if (e.type === 'ticket.issued') out.tickets_sold++
    else if (e.type === 'support.asked') out.questions++
    else if (e.type === 'offer.accepted') out.offers_accepted++
    else if (e.type === 'clip.snapshot') read.add(e.subject)
  }
  out.clips_read = read.size
  return out
}
