import { StoreUnavailableError, type FetchLike, type RemoteConfig } from '../remote-store'
import { kindsFor, parseAggregateKind, type Series, type StoredEvent } from './events'
import type { DayRow, EventSink, MinuteQuery, MinuteRow, ProducerStat, RejectStat, SinkHealth } from './sink'

/** PostgREST on Supabase answers at most 1000 rows a request: pages of this size, and a ceiling so one read cannot run away. */
const PAGE = 1000
const MAX_PAGES = 12


/**
 * The events in Supabase, through plain `fetch` to PostgREST and the tables of `supabase/scena_events.sql`. The headers are the ones of the
 * store (`apikey`, `Authorization`, and `x-scena-key` when an access key is set), so the same anon key plus secret that opens the store opens this.
 *
 * Idempotency: one POST with `Prefer: resolution=ignore-duplicates,return=representation` and `?on_conflict=id`. PostgREST turns it into
 * `insert ... on conflict (id) do nothing`; the answer lists only the rows that really went in, so the rows not listed were duplicates. The
 * `after insert` trigger of the table then adds exactly those rows to the minute and day aggregates, so a replayed batch changes nothing.
 */
export class SupabaseSink implements EventSink {
  readonly kind = 'supabase' as const
  private readonly origin: string
  private readonly headers: Record<string, string>
  private readonly fetchImpl: FetchLike
  private readonly timeoutMs: number

  constructor(config: RemoteConfig) {
    const url = new URL(config.url.trim())
    const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1'
    if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) throw new StoreUnavailableError('SUPABASE_URL trebuie să înceapă cu https://.')
    this.origin = `${url.origin}/rest/v1`
    this.headers = { apikey: config.key, Authorization: `Bearer ${config.key}`, 'Content-Type': 'application/json' }
    if (config.accessKey) this.headers['x-scena-key'] = config.accessKey
    this.fetchImpl = config.fetch ?? ((u, init) => fetch(u, init))
    this.timeoutMs = config.timeoutMs ?? 10_000
  }

  private async call(path: string, init: RequestInit & { headers?: Record<string, string> } = {}): Promise<Response> {
    try {
      return await this.fetchImpl(`${this.origin}/${path}`, { ...init, headers: { ...this.headers, ...init.headers }, signal: AbortSignal.timeout(this.timeoutMs), cache: 'no-store' })
    } catch {
      throw new StoreUnavailableError('Nu pot ajunge la baza de date a evenimentelor.')
    }
  }

  private async rows<T>(path: string): Promise<T[]> {
    const out: T[] = []
    for (let page = 0; page < MAX_PAGES; page++) {
      const res = await this.call(path, { method: 'GET', headers: { Range: `${page * PAGE}-${page * PAGE + PAGE - 1}`, 'Range-Unit': 'items' } })
      if (!res.ok && res.status !== 206) throw new StoreUnavailableError('Citirea evenimentelor a eșuat.')
      const body: unknown = await res.json().catch(() => null)
      if (!Array.isArray(body)) throw new StoreUnavailableError('Citirea evenimentelor a eșuat.')
      out.push(...(body as T[]))
      if (body.length < PAGE) break
    }
    return out
  }

  async append(events: readonly StoredEvent[], _receivedAtMs?: number): Promise<{ accepted: number; duplicates: number }> {
    if (events.length === 0) return { accepted: 0, duplicates: 0 }
    const res = await this.call('scena_events?on_conflict=id&select=id', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify(events) })
    if (!res.ok) throw new StoreUnavailableError('Evenimentele nu au putut fi salvate.')
    const body: unknown = await res.json().catch(() => null)
    if (!Array.isArray(body)) throw new StoreUnavailableError('Evenimentele nu au putut fi salvate.')
    return { accepted: body.length, duplicates: events.length - body.length }
  }

  async minutes({ fromMs, toMs, series, epoch }: MinuteQuery): Promise<MinuteRow[]> {
    if (series.length === 0) return []
    const q = `scena_event_minutes?select=minute,kind,ref,count,amount&minute=gte.${encodeURIComponent(new Date(fromMs).toISOString())}&minute=lt.${encodeURIComponent(new Date(toMs).toISOString())}&kind=in.(${kindsFor(series, epoch).join(',')})&order=minute.asc,kind.asc,ref.asc`
    const rows = await this.rows<{ minute: string; kind: string; ref: string; count: number | string; amount: number | string }>(q)
    return rows.flatMap((r) => {
      const k = parseAggregateKind(r.kind)
      return k ? [{ minute: Date.parse(r.minute), series: k.series, epoch: k.epoch, ref: r.ref, count: Number(r.count), amount: Number(r.amount) }] : []
    })
  }

  async days(days: readonly string[], series: readonly Series[], epoch?: number): Promise<DayRow[]> {
    if (days.length === 0 || series.length === 0) return []
    const q = `scena_event_days?select=day,kind,ref,count,amount&day=in.(${days.join(',')})&kind=in.(${kindsFor(series, epoch).join(',')})&order=day.asc,kind.asc,ref.asc`
    const rows = await this.rows<{ day: string; kind: string; ref: string; count: number | string; amount: number | string }>(q)
    return rows.flatMap((r) => {
      const k = parseAggregateKind(r.kind)
      return k ? [{ day: r.day, series: k.series, epoch: k.epoch, ref: r.ref, count: Number(r.count), amount: Number(r.amount) }] : []
    })
  }

  async lastReceivedAt(): Promise<number | null> {
    const res = await this.call('scena_events?select=received_at&order=received_at.desc&limit=1', { method: 'GET' })
    if (!res.ok) throw new StoreUnavailableError('Citirea evenimentelor a eșuat.')
    const body: unknown = await res.json().catch(() => null)
    const at = Array.isArray(body) ? (body[0] as { received_at?: string } | undefined)?.received_at : undefined
    return at ? Date.parse(at) : null
  }

  async producerStats(sources: readonly string[], nowMs: number): Promise<ProducerStat[]> {
    const since = encodeURIComponent(new Date(nowMs - 5 * 60_000).toISOString())
    return Promise.all(
      sources.map(async (source): Promise<ProducerStat> => {
        const src = encodeURIComponent(source)
        const last = await this.call(`scena_events?select=received_at&source=eq.${src}&order=received_at.desc&limit=1`, { method: 'GET' })
        const lastBody: unknown = last.ok ? await last.json().catch(() => null) : null
        const at = Array.isArray(lastBody) ? (lastBody[0] as { received_at?: string } | undefined)?.received_at : undefined
        // a count without the rows: `Prefer: count=exact` with an empty range answers the total in Content-Range
        const recent = await this.call(`scena_events?select=id&source=eq.${src}&received_at=gte.${since}`, { method: 'HEAD', headers: { Prefer: 'count=exact' } })
        const range = /\/(\d+)$/.exec(recent.headers.get('content-range') ?? '')
        return { source, last_received_at: at ? Date.parse(at) : null, rows_last_5min: range ? Number(range[1]) : 0 }
      }),
    )
  }

  async noteRejects(source: string, counts: Readonly<Record<string, number>>, _nowMs?: number): Promise<void> {
    for (const [reason, n] of Object.entries(counts)) {
      try {
        await this.call('rpc/scena_note_reject', { method: 'POST', body: JSON.stringify({ p_source: source, p_reason: reason, p_n: n }) })
      } catch {
        // counting a refusal is best effort: the batch has been answered already
      }
    }
  }

  async rejects(sinceMs: number): Promise<RejectStat[]> {
    const rows = await this.rows<{ source: string; reason: string; count: number | string }>(`scena_event_rejects?select=source,reason,count&minute=gte.${encodeURIComponent(new Date(sinceMs).toISOString())}`)
    const sum = new Map<string, RejectStat>()
    for (const r of rows) {
      const key = `${r.source}|${r.reason}`
      const have = sum.get(key)
      if (have) have.count += Number(r.count)
      else sum.set(key, { source: r.source, reason: r.reason, count: Number(r.count) })
    }
    return [...sum.values()]
  }

  async health(): Promise<SinkHealth> {
    try {
      const res = await this.call('scena_event_minutes?select=minute&order=minute.desc&limit=1', { method: 'GET' })
      if (!res.ok) return { reachable: false, last_minute: null, error: `PostgREST ${res.status}` }
      const body: unknown = await res.json().catch(() => null)
      const at = Array.isArray(body) ? (body[0] as { minute?: string } | undefined)?.minute : undefined
      return { reachable: true, last_minute: at ? Date.parse(at) : null }
    } catch {
      return { reachable: false, last_minute: null, error: 'unreachable' }
    }
  }
}
