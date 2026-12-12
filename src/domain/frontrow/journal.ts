import type { JournalEntry, JournalReason } from './state'
import { fail, ok, type Result } from './result'

/**
 * The points journal. Entries are only ever added; the balance and the lifetime points are always computed from them,
 * so they can be checked and rebuilt at any time. Every entry has a reason and a reference.
 */

export interface NewEntry {
  fanId: string
  delta: number
  reason: JournalReason
  ref: string
  rank?: number
}

export interface Appended {
  journal: JournalEntry[]
  /** The entry written, or the one that was already there. */
  entry: JournalEntry
  /** True when `reason` and `ref` were already in the journal: nothing was added. */
  duplicate: boolean
}

export function appendPoints(journal: readonly JournalEntry[], input: NewEntry, now: Date): Result<Appended> {
  if (!input.fanId) return fail('journal_fan', 'Fan missing.')
  if (!Number.isInteger(input.delta) || input.delta === 0) return fail('journal_delta', 'Points must be a whole number other than zero.')
  if (!input.reason) return fail('journal_reason', 'Every entry needs a reason.')
  if (!input.ref.trim()) return fail('journal_ref', 'Every entry needs a reference.')
  const existing = journal.find((e) => e.reason === input.reason && e.ref === input.ref)
  if (existing) return ok({ journal: [...journal], entry: existing, duplicate: true })
  const seq = journal.length === 0 ? 1 : journal[journal.length - 1].seq + 1
  const entry: JournalEntry = { id: `j-${seq}`, seq, at: now.toISOString(), fanId: input.fanId, delta: input.delta, reason: input.reason, ref: input.ref, ...(input.rank === undefined ? {} : { rank: input.rank }) }
  return ok({ journal: [...journal, entry], entry, duplicate: false })
}

const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0)

/** What the fan can spend: every entry, positive and negative. */
export const balanceOf = (journal: readonly JournalEntry[], fanId: string): number => sum(journal.filter((e) => e.fanId === fanId).map((e) => e.delta))

/** What the fan has earned over time: only the additions. Levels follow this, so buying something never lowers a level. */
export const lifetimeOf = (journal: readonly JournalEntry[], fanId: string): number => sum(journal.filter((e) => e.fanId === fanId && e.delta > 0).map((e) => e.delta))

/** Points that came from one reference (a submission): all reasons together or one. */
export const earnedFrom = (journal: readonly JournalEntry[], fanId: string, refPrefix: string): number =>
  sum(journal.filter((e) => e.fanId === fanId && (e.ref === refPrefix || e.ref.startsWith(`${refPrefix}#`))).map((e) => e.delta))

/** The balance of every fan, rebuilt from nothing but the journal. */
export function rebuildBalances(journal: readonly JournalEntry[]): Map<string, number> {
  const out = new Map<string, number>()
  for (const e of journal) out.set(e.fanId, (out.get(e.fanId) ?? 0) + e.delta)
  return out
}

/** True when the sequence numbers run 1, 2, 3 ... with no gap and no repeat, and no (reason, ref) pair appears twice. */
export function journalIsConsistent(journal: readonly JournalEntry[]): boolean {
  const seen = new Set<string>()
  for (let i = 0; i < journal.length; i++) {
    const e = journal[i]
    if (e.seq !== i + 1) return false
    const key = `${e.reason}|${e.ref}`
    if (seen.has(key)) return false
    seen.add(key)
  }
  return true
}
