import type { Store } from '../store'
import { dataSourceOf, demoEpoch } from '../ingest/config'
import { dayKeyOf } from '../ingest/events'
import type { DayRow, EventSink, MinuteRow } from '../ingest/sink'

const MIN = 60_000

/**
 * The payments and stock moves a money page needs, read once before the page is built (reading events is asynchronous, the views are not):
 * the payment minutes of the festival day and of the one before, and the day totals of both. Aggregates only, no event, no person.
 */
export interface RevenueFeed {
  at: number
  /** The festival day of `at` and the one before it (`YYYY-MM-DD`, the day turns at 06:00). */
  today: string
  previous: string
  minutes: MinuteRow[]
  days: DayRow[]
  failed: boolean
}

const feeds = new WeakMap<Store, RevenueFeed>()
export const revenueFeedOf = (store: Store): RevenueFeed | null => feeds.get(store) ?? null
export const setRevenueFeed = (store: Store, feed: RevenueFeed | null): void => void (feed ? feeds.set(store, feed) : feeds.delete(store))

/** With the simulation selected it only clears the feed and costs nothing. */
export async function loadRevenueFeed(store: Store, sink: EventSink, now: Date): Promise<void> {
  if (dataSourceOf(store) !== 'live') return setRevenueFeed(store, null)
  const t = now.getTime()
  const today = dayKeyOf(t)
  const previous = dayKeyOf(t - 24 * 60 * MIN)
  const epoch = demoEpoch(store)
  try {
    const [minutes, days] = await Promise.all([
      sink.minutes({ fromMs: t - 48 * 60 * MIN, toMs: t + 11 * MIN, series: ['payment'], epoch }),
      sink.days([today, previous], ['payment', 'stock_move'], epoch),
    ])
    setRevenueFeed(store, { at: t, today, previous, minutes, days, failed: false })
  } catch {
    setRevenueFeed(store, { at: t, today, previous, minutes: [], days: [], failed: true })
  }
}
