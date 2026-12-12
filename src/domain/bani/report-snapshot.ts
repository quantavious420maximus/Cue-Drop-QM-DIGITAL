import type { Store } from '../store'
import { reportFacts, type ReportFacts } from './report'
import { revenueView, type RevenueView } from './revenue'

/**
 * The frozen dataset of the after-event report: one reading of the store at one instant. Every figure on the report page (the tiles, the tables, the
 * lessons) and every sentence of the summary, the local one and the one Claude writes, comes out of this object and out of nothing else, so the tiles and
 * the text cannot disagree. `digest` names the dataset: the summary route writes only from a dataset with the same digest (`sameSnapshot`).
 */
export interface ReportSnapshot {
  /** The instant the store was read at, ISO. */
  taken_at: string
  facts: ReportFacts
  /** The exact money behind the rounded lei of `facts.revenue`, in bani, from the same revenue view. Null: the source did not send that figure. */
  money: { spend: number; topup: number | null; basket: number | null; tickets: number; payments: number }
  /** SHA-256 of the instant, the facts and the money. */
  digest: string
}

const hex = (buf: ArrayBuffer): string => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')

/** The name of a dataset: the same instant, facts and money give the same digest, anything else another one. */
export async function snapshotDigest(s: Pick<ReportSnapshot, 'taken_at' | 'facts' | 'money'>): Promise<string> {
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([s.taken_at, s.facts, s.money]))))
}

const frozen = <T>(v: T): T => {
  if (v && typeof v === 'object' && !Object.isFrozen(v)) {
    Object.freeze(v)
    for (const x of Object.values(v)) frozen(x)
  }
  return v
}

/** Reads the store once, at `now`, and freezes what it found. `rev`: the revenue view of the same store and instant, when the caller already has it. */
export async function takeReportSnapshot(store: Store, now: Date, rev: RevenueView = revenueView(store, now)): Promise<ReportSnapshot> {
  const facts = reportFacts(store, now, rev)
  const money = { spend: rev.totals.spend, topup: rev.totals.topup, basket: rev.totals.basket, tickets: rev.tickets.total, payments: rev.totals.payments }
  const taken_at = now.toISOString()
  return frozen({ taken_at, facts, money, digest: await snapshotDigest({ taken_at, facts, money }) })
}

/** What a page says about the dataset it shows when it asks for the summary. */
export interface SnapshotRef {
  taken_at: string
  digest: string
}

/** A well-formed reference out of a request body, or null. */
export function snapshotRef(body: unknown): SnapshotRef | null {
  if (!body || typeof body !== 'object') return null
  const b = body as Record<string, unknown>
  if (typeof b.taken_at !== 'string' || typeof b.digest !== 'string' || !/^[0-9a-f]{64}$/.test(b.digest)) return null
  const at = Date.parse(b.taken_at)
  return Number.isNaN(at) || new Date(at).toISOString() !== b.taken_at ? null : { taken_at: b.taken_at, digest: b.digest }
}

export const sameSnapshot = (snapshot: ReportSnapshot, ref: SnapshotRef): boolean => snapshot.taken_at === ref.taken_at && snapshot.digest === ref.digest
