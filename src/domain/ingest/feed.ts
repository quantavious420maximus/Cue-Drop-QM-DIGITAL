import { festivalMinute } from '../control/programme'
import { controlClock } from '../control/state'
import { DAY } from '../control/telemetry'
import type { Store } from '../store'
import { dataSourceOf, demoEpoch } from './config'
import { dayKeyOf, type Series } from './events'
import type { DayRow, EventSink, MinuteRow } from './sink'

const MIN = 60_000

/** How far back the minute rows of the gates and payments go: the trace of the issues (two hours) and a margin. */
export const FEED_WINDOW_MIN = 130
/** Stock moves are many (every product of every place), so only the last minutes are read; the level comes from the day totals. */
export const STOCK_WINDOW_MIN = 12
/** Pings are one row per cell per minute, so only the last minutes are read. */
export const PING_WINDOW_MIN = 6

/**
 * What one request needs from the events, read once before the request runs (reading events is asynchronous, the telemetry is not).
 * It is a snapshot of aggregates: minutes, day totals and the moment the last event arrived. No event is in it.
 */
export interface LiveFeed {
  /** The instant it was read for, ms. */
  at: number
  /** The festival's opening on the clock the screen follows, as a real instant, ms. */
  openMs: number
  lastReceivedAt: number | null
  minutes: MinuteRow[]
  days: DayRow[]
  /** The sink could not be read: nothing here is current. */
  failed: boolean
}

const feeds = new WeakMap<Store, LiveFeed>()
/** With `cacheMs`, one read serves the polls of the same second: ten open screens are one read, not ten. */
const recent = new WeakMap<EventSink, { at: number; feed: LiveFeed }>()

export const liveFeedOf = (store: Store): LiveFeed | null => feeds.get(store) ?? null
export const setLiveFeed = (store: Store, feed: LiveFeed | null): void => void (feed ? feeds.set(store, feed) : feeds.delete(store))

/** The festival's opening as a real instant: now, minus the minutes the day's clock has run since the gates opened. */
export function openingMs(store: Store, now: Date): number {
  const uNow = festivalMinute(controlClock(store, now))
  return now.getTime() - (uNow - DAY.open) * MIN
}

const DAY_SERIES: Series[] = ['gate_in', 'gate_out', 'stock_move']
const CORE_SERIES: Series[] = ['gate_in', 'gate_out', 'payment', 'staff_checkin']

/**
 * Reads the feed for this request and hangs it on the store (a WeakMap, not the store's data: nothing is saved). With the simulation
 * selected it only clears it and costs nothing. Called by `withStore` and `readStore`, so every route and page that builds a view has it.
 */
export async function loadLiveFeed(store: Store, sink: EventSink, now: Date, cacheMs = 0): Promise<void> {
  if (dataSourceOf(store) !== 'live') return setLiveFeed(store, null)
  const hit = recent.get(sink)
  if (cacheMs > 0 && hit && Math.abs(now.getTime() - hit.at) < cacheMs) return setLiveFeed(store, hit.feed)
  const t = now.getTime()
  const openMs = openingMs(store, now)
  const epoch = demoEpoch(store)
  const keys = new Set<string>([dayKeyOf(Math.min(openMs, t)), dayKeyOf(t)])
  let feed: LiveFeed
  try {
    const to = t + 11 * MIN
    const [core, stock, pings, days, last] = await Promise.all([
      sink.minutes({ fromMs: t - FEED_WINDOW_MIN * MIN, toMs: to, series: CORE_SERIES, epoch }),
      sink.minutes({ fromMs: t - STOCK_WINDOW_MIN * MIN, toMs: to, series: ['stock_move'], epoch }),
      sink.minutes({ fromMs: t - PING_WINDOW_MIN * MIN, toMs: to, series: ['location_ping'], epoch }),
      sink.days([...keys], DAY_SERIES, epoch),
      sink.lastReceivedAt(),
    ])
    feed = { at: t, openMs, lastReceivedAt: last, minutes: [...core, ...stock, ...pings], days, failed: false }
  } catch {
    feed = { at: t, openMs, lastReceivedAt: null, minutes: [], days: [], failed: true }
  }
  recent.set(sink, { at: t, feed })
  setLiveFeed(store, feed)
}

/**
 * The feed for a moment in the past, for the time cursor with the live source. The same snapshot of aggregates as `loadLiveFeed`, but taken
 * from the opening of the day up to the moment (and a margin), because the day totals that the trace takes rows off of must stop at the
 * same place the rows do. The totals are built from those same minute rows, so a past moment is counted the way it was, never with what
 * arrived after it. Read only: the sink is only read, and the caller hangs the feed on the store for one view and takes it off again.
 */
export async function loadHistoricFeed(store: Store, sink: EventSink, at: Date): Promise<LiveFeed> {
  const t = at.getTime()
  const openMs = openingMs(store, at)
  const epoch = demoEpoch(store)
  const to = t + 11 * MIN
  try {
    const [rows, pings] = await Promise.all([
      sink.minutes({ fromMs: Math.min(openMs, t) - MIN, toMs: to, series: [...CORE_SERIES, 'stock_move'], epoch }),
      sink.minutes({ fromMs: t - PING_WINDOW_MIN * MIN, toMs: to, series: ['location_ping'], epoch }),
    ])
    const totals = new Map<string, DayRow>()
    for (const r of rows) {
      if (!DAY_SERIES.includes(r.series)) continue
      const day = dayKeyOf(r.minute)
      const k = `${day}|${r.series}|${r.ref}`
      const have = totals.get(k)
      if (have) {
        have.count += r.count
        have.amount += r.amount
      } else totals.set(k, { day, series: r.series, ref: r.ref, epoch: r.epoch, count: r.count, amount: r.amount })
    }
    // the last event "received" at that moment is the newest minute with data up to it
    const seen = rows.filter((r) => r.minute <= t).reduce((m, r) => Math.max(m, r.minute + MIN), 0)
    return { at: t, openMs, lastReceivedAt: seen > 0 ? Math.min(seen, t) : null, minutes: [...rows, ...pings], days: [...totals.values()], failed: false }
  } catch {
    return { at: t, openMs, lastReceivedAt: null, minutes: [], days: [], failed: true }
  }
}
