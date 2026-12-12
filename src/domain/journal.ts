import { simRunOf } from './control/state'
import { archiveOf } from './journal-archive'
import type { Store } from './store'
import type { JournalEvent } from './types'

export type { JournalEvent }

const SEQ_COUNTER = 'journal_seq'

/** The `seq` of an event: its own, or, for one saved before `seq` existed, its place in the journal. */
export const seqOf = (e: Pick<JournalEvent, 'seq'>, index: number): number => (typeof e.seq === 'number' ? e.seq : index + 1)

/**
 * The events newest first by the moment they happened (`at`), and by `seq` when two share a moment. The journal itself is in the order things were
 * written, which is not the order they happened in: the seeded history is written in blocks (orders of October after the documents of November), so
 * „the last ones written” are not „the latest ones”. Anything that shows „the latest” must go through here.
 */
export function newestFirst<T extends Pick<JournalEvent, 'at' | 'seq'>>(events: readonly T[]): T[] {
  return [...events].sort((a, b) => {
    const dt = Date.parse(b.at) - Date.parse(a.at)
    return Number.isNaN(dt) || dt === 0 ? b.seq - a.seq : dt
  })
}

/**
 * The `n` newest events, in the same order `newestFirst` gives them, without sorting the whole journal: each event's moment is read once and the few that
 * can still be among the newest are kept. A control screen asks for these twenty times a minute and wants twelve lines.
 */
export function newestN<T extends Pick<JournalEvent, 'at' | 'seq'>>(events: readonly T[], n: number): T[] {
  if (n >= events.length) return newestFirst(events)
  type K = { e: T; t: number }
  const before = (a: K, b: K): boolean => {
    const dt = b.t - a.t
    return Number.isNaN(dt) || dt === 0 ? b.e.seq - a.e.seq < 0 : dt < 0
  }
  const top: K[] = []
  for (const e of events) {
    const k: K = { e, t: Date.parse(e.at) }
    if (top.length >= n && !before(k, top[top.length - 1])) continue
    let lo = 0
    let hi = top.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (before(top[mid], k)) lo = mid + 1
      else hi = mid
    }
    top.splice(lo, 0, k)
    if (top.length > n) top.pop()
  }
  return top.map((k) => k.e)
}

/** The `seq` of the newest event, 0 for an empty journal. */
export function headSeq(store: Store): number {
  return store.counters.get(SEQ_COUNTER) ?? journalSize(store)
}

/** How many events the journal holds: the ones in the row and the older ones kept in the archive table (the same number as before the archive existed). */
export function journalSize(store: Store): number {
  return archiveOf(store).archived + store.journal.all().length
}

/**
 * The kinds of lines a simulation run makes (what Event Control, the field, QM, the messages and the registers write while the prepared evening is on). Only
 * these take the mark of the run: an order paid by a real buyer during a rehearsal is not of the simulation and stays in every count.
 */
const RUN_TYPES = ['control.', 'decision.', 'task.', 'mesaje.', 'teren.', 'qm.', 'financiar.restock'] as const
const ofARun = (type: string): boolean => RUN_TYPES.some((p) => type.startsWith(p))

/**
 * The journal as the screens that say what happened read it (the brief, the signals, the counters, the day's issues, a place's activity, QM): without the
 * lines of a simulation run that has ended. The journal itself keeps every line; the audit pages read `store.journal.all()`.
 */
export function operationalJournal(store: Store): JournalEvent[] {
  const all = store.journal.all()
  const on = simRunOf(store)
  return all.some((e) => e.run !== undefined && e.run !== on) ? all.filter((e) => e.run === undefined || e.run === on) : all
}

export function append(store: Store, e: Omit<JournalEvent, 'id' | 'at' | 'seq'>, now: Date): JournalEvent {
  const seq = headSeq(store) + 1
  store.counters.set(SEQ_COUNTER, seq)
  const run = e.run ?? (ofARun(e.type) ? simRunOf(store) : undefined)
  const event: JournalEvent = Object.freeze({
    ...e,
    ...(run !== undefined ? { run } : {}),
    data: Object.freeze({ ...e.data }),
    id: crypto.randomUUID(),
    seq,
    at: now.toISOString(),
  })
  store.journal.append(event)
  return event
}

export function list(store: Store, filter?: { type?: string; subject?: string }): JournalEvent[] {
  return store.journal
    .all()
    .filter((e) => (!filter?.type || e.type === filter.type) && (!filter?.subject || e.subject === filter.subject))
}
