import { append } from '../journal'
import type { Store } from '../store'
import type { Result, SupportCase } from '../types'

export type { SupportCase }

export function openCases(store: Store): SupportCase[] {
  return [...store.cases.values()].filter((c) => c.status === 'open').sort((a, b) => a.created_at.localeCompare(b.created_at))
}

export function allCases(store: Store): SupportCase[] {
  return [...store.cases.values()].sort((a, b) => a.created_at.localeCompare(b.created_at))
}

/** Closing a closed case changes nothing. */
export function closeCase(store: Store, id: string, by: string, now: Date): Result<SupportCase> {
  const found = store.cases.get(id)
  if (!found) return { ok: false, errors: [{ code: 'CASE_NOT_FOUND', message: `Cazul ${id} nu există.` }] }
  if (found.status === 'closed') return { ok: true, value: found }
  const closed: SupportCase = { ...found, status: 'closed', closed_at: now.toISOString() }
  store.cases.set(id, closed)
  append(store, { type: 'support.case_closed', actor: by, subject: `case:${id}`, data: { intent: found.intent }, synthetic: true }, now)
  return { ok: true, value: closed }
}

/** Questions answered since `since`, by intent, most frequent first. */
export function intentCounts(store: Store, since: Date): { intent: string; count: number }[] {
  const from = since.toISOString()
  const counts = new Map<string, number>()
  for (const e of store.journal.all()) {
    if (e.type !== 'support.answered' || e.at < from) continue
    const intent = String(e.data.intent)
    counts.set(intent, (counts.get(intent) ?? 0) + 1)
  }
  return [...counts.entries()].map(([intent, count]) => ({ intent, count })).sort((a, b) => b.count - a.count || a.intent.localeCompare(b.intent))
}
