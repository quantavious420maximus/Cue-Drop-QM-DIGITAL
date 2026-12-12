import { accreditationsOf } from '../acreditari/lookup'
import { TICKETING_KINDS, type TicketingKind } from '../ingest/events'
import { oameniState } from '../oameni/state'
import type { Store } from '../store'
import type { OutboxIntent, OutboxIntentType, PlatformJournalEntry } from '../types'
import { ticketing } from './index'
import { isStandIn, journalNewestFirst, lastMirrorEventAt, mirrorOrders, mirrorTickets } from './mirror'
import { outboxCounts, outboxIntents } from './outbox'

/** How many rows of the journal and of the outbox the page lists. */
export const RECENT_LIMIT = 8

/** A count split by who sent it: the stand-in shop (`source: demo-emitter`) or anything else, which is a platform. */
export interface SourceSplit {
  total: number
  standIn: number
  platform: number
}

/**
 * Everything the "Integrare" page says in numbers, counted from the store and read through the same doors the app uses: the port for what the stand-in shop
 * holds, `mirror.ts` for what the ticketing contract brought in, `outbox.ts` for what Scena wrote down. Nothing here is made up, written or timed: a count of
 * nothing is 0 and a time that never happened is null.
 */
export interface IntegrationOverview {
  /** What the port serves today: always the stand-in shop's data (the real adapter answers `neconectat` to every call). */
  port: { products: number; orders: number; tickets: number }
  /** What the ticketing contract brought in. */
  mirror: {
    orders: SourceSplit
    tickets: SourceSplit
    /** Orders given back in full / in part, and tickets read at a gate, as the platform said it. */
    refundedOrders: number
    checkedInTickets: number
    /** Events in the journal, in all and by type; every type is present. */
    journal: number
    byKind: Record<TicketingKind, number>
    /** When Scena last took in an event of the contract (any sender) and of a sender that is not the stand-in; null when none. */
    lastAt: string | null
    lastPlatformAt: string | null
    /** True once an event from a sender other than the stand-in has been taken in. */
    heardFromPlatform: boolean
    recent: PlatformJournalEntry[]
  }
  /** What Scena holds of its own: only counts of records that exist. */
  scena: { posts: number; accreditations: number; decisions: number; journalEvents: number; trackedLinks: number; frontrowRequests: number; qmQuestions: number }
  outbox: { total: number; byType: Record<OutboxIntentType, number>; recent: OutboxIntent[] }
}

const split = (rows: readonly { source: string }[]): SourceSplit => {
  const standIn = rows.filter(isStandIn).length
  return { total: rows.length, standIn, platform: rows.length - standIn }
}

const iso = (ms: number | null): string | null => (ms === null ? null : new Date(ms).toISOString())

export function integrationOverview(store: Store): IntegrationOverview {
  const port = ticketing(store)
  const orders = mirrorOrders(store)
  const tickets = mirrorTickets(store)
  const byKind = Object.fromEntries(TICKETING_KINDS.map((k) => [k, 0])) as Record<TicketingKind, number>
  for (const e of store.platformJournal.values()) if (e.kind in byKind) byKind[e.kind as TicketingKind]++
  const journal = journalNewestFirst(store)
  const platformEvents = journal.filter((e) => !isStandIn(e))
  const intents = outboxIntents(store)
  return {
    port: { products: port.productCount(), orders: port.orderCount(), tickets: port.ticketCount() },
    mirror: {
      orders: split(orders),
      tickets: split(tickets),
      refundedOrders: orders.filter((o) => o.refunded > 0).length,
      checkedInTickets: tickets.filter((t) => t.checked_in).length,
      journal: journal.length,
      byKind,
      lastAt: iso(lastMirrorEventAt(store)),
      lastPlatformAt: platformEvents.length === 0 ? null : platformEvents[0].received_at,
      heardFromPlatform: platformEvents.length > 0,
      recent: journal.slice(0, RECENT_LIMIT),
    },
    scena: {
      posts: store.posts.size,
      accreditations: accreditationsOf(oameniState(store)).length,
      decisions: store.decisions.size,
      journalEvents: store.journal.all().length,
      trackedLinks: store.buclaLinks.size,
      frontrowRequests: [...store.frontrow.values()].filter((r) => r.kind === 'request').length,
      qmQuestions: store.qmLog.get('log')?.entries.length ?? 0,
    },
    outbox: { total: intents.length, byType: outboxCounts(store), recent: intents.slice(0, RECENT_LIMIT) },
  }
}
