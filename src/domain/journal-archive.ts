import type { Store } from './store'

/**
 * The journal only ever grows, and it travels inside the one row of the store: every write sends it, every reader downloads it (CTO audit, 4.4).
 * The remote store therefore keeps the newest `JOURNAL_KEEP` events in the row and moves the older ones to the append-only table `scena_journal`
 * (`supabase/scena_journal.sql`), in batches, so the row stops growing with it. Nothing else moves: the other collections stay where they are.
 *
 * What the row says about it lives in two counters, so it is written in the same save as the cut itself and an older build of the app, which keeps
 * every counter it finds, carries them through without knowing them:
 *  - `journal_gen`: which generation of the archive belongs to this journal. A reset or a restore replaces the counters, so the generation is gone and
 *    the next archive starts a new one: the rows of the old generation stay in the table (nothing is ever deleted) and are never read again.
 *  - `journal_archived`: how many of the oldest events are in the table and not in the row.
 */
export const JOURNAL_KEEP = 5000
/** The row may hold this many events more than `JOURNAL_KEEP` before a cut is made, so the table is written in batches and not on every event. */
export const JOURNAL_SLACK = 500
/** The most events one save moves, so one save never spends long on the table. */
export const JOURNAL_BATCH = 2000
/** The smallest tail an operator may ask for: the seeded history alone is about 400 events and pages count „today” from the journal. */
export const JOURNAL_KEEP_MIN = 1000

export const GEN_COUNTER = 'journal_gen'
export const ARCHIVED_COUNTER = 'journal_archived'
/** The counters that describe the archive. They are not state of the demo: a reset preview must not list them, and a backup must not carry them (it holds the whole journal). */
export const ARCHIVE_COUNTERS: ReadonlySet<string> = new Set([GEN_COUNTER, ARCHIVED_COUNTER])

/** How many of the oldest events are kept outside the row, and under which generation. 0 and 0 when the journal is whole in the row. */
export function archiveOf(store: Pick<Store, 'counters'>): { gen: number; archived: number } {
  const archived = store.counters.get(ARCHIVED_COUNTER) ?? 0
  const gen = store.counters.get(GEN_COUNTER) ?? 0
  return archived > 0 && gen > 0 ? { gen, archived } : { gen: 0, archived: 0 }
}

/** The tail asked for by `SCENA_JOURNAL_KEEP`: a whole number from `JOURNAL_KEEP_MIN`; empty or anything else is the default (the longer the tail, the closer to today). */
export function parseJournalKeep(raw: string | undefined): number {
  const n = Number((raw ?? '').trim())
  return Number.isInteger(n) && n >= JOURNAL_KEEP_MIN ? n : JOURNAL_KEEP
}

/** A generation number: a random whole number from 1 to 2^52 - 1, so two writers that start one at the same moment do not share it. */
export function newGeneration(): number {
  const [hi, lo] = crypto.getRandomValues(new Uint32Array(2))
  return Math.max(1, (hi % 0x100000) * 0x100000000 + lo)
}
