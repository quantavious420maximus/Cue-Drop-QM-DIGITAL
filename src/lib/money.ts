import { loadRevenueFeed } from '../domain/bani/feed'
import type { Store } from '../domain/store'
import { getEventSink } from '../twin/ingest-context'
import { readStore } from '../twin/request'

/**
 * The store for a money page or route: brought up to date, with the payments of the day and the day before read from the events when the live
 * source is chosen (the simulation reads nothing extra). The views that follow are synchronous, so nothing can change the feed in between.
 */
export async function readMoneyStore(now: Date = new Date()): Promise<Store> {
  const store = await readStore()
  await loadRevenueFeed(store, getEventSink(), now)
  return store
}
