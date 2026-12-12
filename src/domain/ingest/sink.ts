import { dayKeyOf, epochOf, minuteOf, seriesOf, type Series, type StoredEvent } from './events'

/** One minute of one series for one place: how many events (the sum of their weights) and the total of their amounts. */
export interface MinuteRow {
  /** Start of the minute, ms since the epoch. */
  minute: number
  series: Series
  ref: string
  /** The demo emitter's epoch the row counts (0: events of no epoch, which every screen counts). */
  epoch: number
  count: number
  amount: number
}
/** The same for a whole festival day (the day turns at 06:00): the running totals the minutes cannot give without reading all of them. */
export interface DayRow {
  day: string
  series: Series
  ref: string
  epoch: number
  count: number
  amount: number
}
export interface ProducerStat {
  source: string
  last_received_at: number | null
  /** Rows received in the last five minutes (a weighted event is one row). */
  rows_last_5min: number
}
export interface RejectStat {
  source: string
  reason: string
  count: number
}
export interface SinkHealth {
  reachable: boolean
  /** The newest minute with data, ms, or null. */
  last_minute: number | null
  error?: string
}

export interface MinuteQuery {
  fromMs: number
  toMs: number
  series: readonly Series[]
  /** The demo epoch to count besides the events of no epoch. Missing or 0: only events of no epoch. */
  epoch?: number
}

/**
 * Where events are kept. Appending is idempotent on the event id: an id already stored is counted as a duplicate and changes nothing,
 * neither the events nor the aggregates. The aggregates are kept by the sink itself (the database trigger, or the memory sink's own
 * bookkeeping) so a reader never has to read events.
 */
export interface EventSink {
  readonly kind: 'memory' | 'supabase'
  append(events: readonly StoredEvent[], receivedAtMs: number): Promise<{ accepted: number; duplicates: number }>
  minutes(query: MinuteQuery): Promise<MinuteRow[]>
  days(days: readonly string[], series: readonly Series[], epoch?: number): Promise<DayRow[]>
  /** When the newest event arrived, ms (the clock of the receiver, not the event's own), or null when nothing ever did. */
  lastReceivedAt(): Promise<number | null>
  producerStats(sources: readonly string[], nowMs: number): Promise<ProducerStat[]>
  noteRejects(source: string, counts: Readonly<Record<string, number>>, nowMs: number): Promise<void>
  rejects(sinceMs: number): Promise<RejectStat[]>
  health(): Promise<SinkHealth>
}

/** How long the memory sink keeps individual events (the aggregates stay). A development convenience: nothing here is durable. */
const MEMORY_EVENT_CAP = 200_000

/** The memory sink: tests and local development. One process, nothing durable. */
export class MemorySink implements EventSink {
  readonly kind = 'memory' as const
  private readonly events = new Map<string, { e: StoredEvent; receivedAt: number }>()
  private readonly minuteRows = new Map<string, MinuteRow>()
  private readonly dayRows = new Map<string, DayRow>()
  private readonly rejectRows = new Map<string, { source: string; reason: string; minute: number; count: number }>()
  private last: number | null = null

  async append(events: readonly StoredEvent[], receivedAtMs: number): Promise<{ accepted: number; duplicates: number }> {
    let accepted = 0
    for (const e of events) {
      if (this.events.has(e.id)) continue
      accepted++
      this.events.set(e.id, { e: { ...e, received_at: e.received_at || new Date(receivedAtMs).toISOString() }, receivedAt: receivedAtMs })
      const series = seriesOf(e)
      const epoch = epochOf(e)
      const ms = Date.parse(e.ts)
      const add = (map: Map<string, MinuteRow | DayRow>, key: string, row: MinuteRow | DayRow): void => {
        const have = map.get(key)
        if (have) {
          have.count += e.n
          have.amount += e.amount * e.n
        } else map.set(key, { ...row, count: e.n, amount: e.amount * e.n })
      }
      add(this.minuteRows as Map<string, MinuteRow | DayRow>, `${minuteOf(ms)}|${series}|${epoch}|${e.ref}`, { minute: minuteOf(ms), series, ref: e.ref, epoch, count: 0, amount: 0 })
      add(this.dayRows as Map<string, MinuteRow | DayRow>, `${dayKeyOf(ms)}|${series}|${epoch}|${e.ref}`, { day: dayKeyOf(ms), series, ref: e.ref, epoch, count: 0, amount: 0 } as DayRow)
      this.last = Math.max(this.last ?? 0, receivedAtMs)
    }
    if (this.events.size > MEMORY_EVENT_CAP) {
      let drop = this.events.size - MEMORY_EVENT_CAP
      for (const id of this.events.keys()) {
        if (drop-- <= 0) break
        this.events.delete(id)
      }
    }
    return { accepted, duplicates: events.length - accepted }
  }

  async minutes({ fromMs, toMs, series, epoch }: MinuteQuery): Promise<MinuteRow[]> {
    const wanted = new Set<string>(series)
    return [...this.minuteRows.values()].filter((r) => r.minute >= fromMs && r.minute < toMs && wanted.has(r.series) && (r.epoch === 0 || r.epoch === epoch)).map((r) => ({ ...r }))
  }

  async days(days: readonly string[], series: readonly Series[], epoch?: number): Promise<DayRow[]> {
    const d = new Set(days)
    const s = new Set<string>(series)
    return [...this.dayRows.values()].filter((r) => d.has(r.day) && s.has(r.series) && (r.epoch === 0 || r.epoch === epoch)).map((r) => ({ ...r }))
  }

  async lastReceivedAt(): Promise<number | null> {
    return this.last
  }

  async producerStats(sources: readonly string[], nowMs: number): Promise<ProducerStat[]> {
    return sources.map((source) => {
      let last: number | null = null
      let recent = 0
      for (const { e, receivedAt } of this.events.values()) {
        if (e.source !== source) continue
        last = Math.max(last ?? 0, receivedAt)
        if (receivedAt >= nowMs - 5 * 60_000) recent++
      }
      return { source, last_received_at: last, rows_last_5min: recent }
    })
  }

  async noteRejects(source: string, counts: Readonly<Record<string, number>>, nowMs: number): Promise<void> {
    const minute = minuteOf(nowMs)
    for (const [reason, n] of Object.entries(counts)) {
      const key = `${minute}|${source}|${reason}`
      const have = this.rejectRows.get(key)
      if (have) have.count += n
      else this.rejectRows.set(key, { source, reason, minute, count: n })
    }
  }

  async rejects(sinceMs: number): Promise<RejectStat[]> {
    const sum = new Map<string, RejectStat>()
    for (const r of this.rejectRows.values()) {
      if (r.minute < sinceMs) continue
      const key = `${r.source}|${r.reason}`
      const have = sum.get(key)
      if (have) have.count += r.count
      else sum.set(key, { source: r.source, reason: r.reason, count: r.count })
    }
    return [...sum.values()]
  }

  async health(): Promise<SinkHealth> {
    let newest: number | null = null
    for (const r of this.minuteRows.values()) newest = Math.max(newest ?? 0, r.minute)
    return { reachable: true, last_minute: newest }
  }

  /** The stored row of an event id, with both its times (`ts`, the sender's, and `received_at`, Scena's), or null. */
  stored(id: string): StoredEvent | null {
    return this.events.get(id)?.e ?? null
  }

  /** For tests: forget everything. */
  clear(): void {
    this.events.clear()
    this.minuteRows.clear()
    this.dayRows.clear()
    this.rejectRows.clear()
    this.last = null
  }

  get size(): number {
    return this.events.size
  }
}
