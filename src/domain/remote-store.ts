import { ARCHIVE_COUNTERS, ARCHIVED_COUNTER, GEN_COUNTER, JOURNAL_BATCH, JOURNAL_KEEP, JOURNAL_SLACK, archiveOf, newGeneration, parseJournalKeep } from './journal-archive'
import { ReadOnlyError } from './ops/read-only'
import { describe, idOf, KEEP_BACKUPS, type Backup, type BackupMeta, type BackupStore } from './ops/backup'
import { isSnapshot, restoreSnapshot, takeSnapshot, type BuiltStore, type Snapshot } from './snapshot'
import type { JournalEvent } from './types'
import { buildStore, COLLECTION_NAMES, type Store } from './store'

export type FetchLike = (url: string, init?: RequestInit) => Promise<Response>

export interface RemoteConfig {
  /** `https://<project>.supabase.co`, no trailing slash needed. */
  url: string
  /** The service role key. It never leaves the server. */
  key: string
  /** Optional second secret, sent as `x-scena-key`. Needed when `key` is a public (anon) key and the table's policies check this header. */
  accessKey?: string
  fetch?: FetchLike
  /** The table and the row; the defaults are the ones in `supabase/scena_store.sql`. */
  table?: string
  rowId?: string
  timeoutMs?: number
  /** Told what happens to the store, for the status page. It never receives a payload, a key or a message: only the fact and a class of error. */
  observe?: StoreObserver
  /** The archive of the oldest journal events (`supabase/scena_journal.sql`). Every field has a default; the tests lower them. */
  journal?: JournalConfig
}

export interface JournalConfig {
  /** The newest events that stay in the row. Default `JOURNAL_KEEP`. */
  keep?: number
  /** How far past `keep` the row may go before a cut is made. Default `JOURNAL_SLACK`. */
  slack?: number
  /** The most events moved by one save. Default `JOURNAL_BATCH`. */
  batch?: number
  table?: string
  /** One call to the table may take this long; the table is never worth a long wait. Default 3 s. */
  timeoutMs?: number
  /** After a failed attempt the table is left alone this long, so a table that is missing costs one short call a minute and not one on every save. Default 60 s. */
  retryAfterMs?: number
}

export interface StoreObserver {
  ok(): void
  fail(errorClass: 'timeout' | 'network' | 'server' | 'conflict'): void
  wrote(): void
  /** The archive table answered (`ok`) or did not (a class of error): the journal then simply stays in the row. */
  journal?(outcome: { ok: true } | { ok: false; errorClass: 'timeout' | 'network' | 'server' | 'bad_request' }): void
}

/** The name of the row this deployment keeps its data in when none is chosen. */
export const DEFAULT_ROW = 'main'

/**
 * The row of the table a deployment uses (`SCENA_STORE_ROW`), so a stage deployment and a jury deployment can keep separate data in one table.
 * Lower case letters, digits, `-` and `_`, up to 32, starting with a letter or a digit. Anything else is an error, not a quiet fallback: a typo must not
 * send a deployment to the wrong data.
 */
export function parseStoreRow(raw: string | undefined): string {
  const value = (raw ?? '').trim()
  if (value === '') return DEFAULT_ROW
  if (!/^[a-z0-9][a-z0-9_-]{0,31}$/.test(value)) throw new StoreUnavailableError('SCENA_STORE_ROW poate avea doar litere mici, cifre, - și _ (cel mult 32 de caractere).')
  return value
}

/** Somebody else saved a change at the same time, twice in a row. Nothing of ours was written. */
export class StoreConflictError extends Error {
  constructor() {
    super('Altcineva a modificat aceleași date chiar acum și schimbarea ta nu a fost salvată. Încearcă din nou.')
    this.name = 'StoreConflictError'
  }
}

/** The remote store cannot be reached or is not set up. The message is safe to show. */
export class StoreUnavailableError extends Error {
  constructor(message = 'Nu pot ajunge la baza de date. Încearcă din nou peste câteva secunde.') {
    super(message)
    this.name = 'StoreUnavailableError'
  }
}

/** `SCENA_STORE=supabase` with its two variables, or null for the file and memory stores. Half a configuration is an error, not a silent fallback. */
export function remoteConfigFromEnv(env: Record<string, string | undefined>): RemoteConfig | null {
  if ((env.SCENA_STORE ?? '').trim().toLowerCase() !== 'supabase') return null
  const url = (env.SUPABASE_URL ?? '').trim()
  const key = (env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim()
  if (url === '' || key === '') throw new StoreUnavailableError('SCENA_STORE=supabase cere SUPABASE_URL și SUPABASE_SERVICE_ROLE_KEY.')
  const accessKey = (env.SCENA_STORE_ACCESS_KEY ?? '').trim()
  const rowId = parseStoreRow(env.SCENA_STORE_ROW)
  const base: RemoteConfig = accessKey === '' ? { url, key, rowId } : { url, key, accessKey, rowId }
  const keep = parseJournalKeep(env.SCENA_JOURNAL_KEEP)
  return keep === JOURNAL_KEEP ? base : { ...base, journal: { keep } }
}

/** Errors that only steer Next.js (redirect, not found): the request went fine, so its changes are kept. */
function isControlFlow(error: unknown): boolean {
  const digest = typeof error === 'object' && error !== null && 'digest' in error ? String((error as { digest: unknown }).digest) : ''
  return digest.startsWith('NEXT_REDIRECT') || digest.startsWith('NEXT_NOT_FOUND') || digest.startsWith('NEXT_HTTP_ERROR_FALLBACK')
}

export type CommitResult = 'clean' | 'saved' | 'conflict'

export interface RunOptions {
  /** Asked after the job, before anything is saved: true when the caller may not change the data (read-only mode). The job's changes are then dropped and `ReadOnlyError` is thrown. */
  denyWrites?: () => Promise<boolean> | boolean
}

/**
 * The store as one row in a table, reached with `fetch` only. The copy in memory is the working copy:
 * before a request it is brought up to date when the row has a newer version, and after the request, if anything
 * changed, it is written back as `version + 1`, only when the row still has the version we read. Two requests that
 * change the data at the same time cannot both win: the second one reloads and tries once more, then reports.
 */
export class RemoteStore {
  readonly store: Store
  private readonly built: BuiltStore
  private readonly fetchImpl: FetchLike
  private readonly base: string
  private readonly row: string
  private readonly headers: Record<string, string>
  private readonly timeoutMs: number
  private readonly journalBase: string
  private readonly journalCfg: Required<Omit<JournalConfig, 'table'>>
  /** The archive is left alone until this instant (milliseconds of the injected clock) after a failed attempt. */
  private journalRetryAt = 0
  private readonly observer: StoreObserver | undefined
  /** -1: never loaded. 0: no row yet, the first save inserts it. */
  private version = -1
  private baseline: string | null = null
  private dirty = false
  private tail: Promise<unknown> = Promise.resolve()

  constructor(
    config: RemoteConfig,
    /** Fills an empty store with the starting data, when the table has no row yet. */
    private readonly seed: (store: Store, now: Date) => void,
    private readonly clock: () => Date = () => new Date(),
    /**
     * Brings a row saved by an older version up to date after every read of the row (the seeds that are versioned run here, so a new
     * seed reaches a store that already exists). It must change nothing when the data is current: what it does change is saved by the next commit.
     */
    private readonly upgrade: ((store: Store, now: Date) => void) | null = null,
  ) {
    const url = new URL(config.url.trim())
    const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1'
    if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) throw new StoreUnavailableError('SUPABASE_URL trebuie să înceapă cu https://.')
    this.base = `${url.origin}/rest/v1/${encodeURIComponent(config.table ?? 'scena_store')}`
    this.row = encodeURIComponent(config.rowId ?? DEFAULT_ROW)
    this.journalBase = `${url.origin}/rest/v1/${encodeURIComponent(config.journal?.table ?? 'scena_journal')}`
    this.journalCfg = {
      keep: config.journal?.keep ?? JOURNAL_KEEP,
      slack: config.journal?.slack ?? JOURNAL_SLACK,
      batch: config.journal?.batch ?? JOURNAL_BATCH,
      timeoutMs: config.journal?.timeoutMs ?? 3_000,
      retryAfterMs: config.journal?.retryAfterMs ?? 60_000,
    }
    this.observer = config.observe
    this.headers = { apikey: config.key, Authorization: `Bearer ${config.key}`, 'Content-Type': 'application/json' }
    if (config.accessKey) this.headers['x-scena-key'] = config.accessKey
    this.fetchImpl = config.fetch ?? ((u, init) => fetch(u, init))
    this.timeoutMs = config.timeoutMs ?? 10_000
    this.built = buildStore(() => {
      this.dirty = true
    })
    this.store = this.built.store
  }

  /** The version this copy was read at, or -1 when it was never loaded. */
  get localVersion(): number {
    return this.version
  }

  get hasUnsavedChanges(): boolean {
    return this.dirty
  }

  /** The name of the row this instance reads and writes. */
  get rowName(): string {
    return decodeURIComponent(this.row)
  }

  private async call(url: string, init: RequestInit): Promise<Response> {
    try {
      const res = await this.fetchImpl(url, { ...init, headers: { ...this.headers, ...(init.headers as Record<string, string> | undefined) }, signal: AbortSignal.timeout(this.timeoutMs) })
      if (res.status >= 500) this.observer?.fail('server')
      else this.observer?.ok()
      return res
    } catch (e) {
      this.observer?.fail(/timeout|abort/i.test((e as { name?: string } | null)?.name ?? '') ? 'timeout' : 'network')
      throw new StoreUnavailableError()
    }
  }

  /** A cheap look at the row: its version and how long the answer took. Takes no place in line and changes nothing. */
  async ping(): Promise<{ ok: true; ms: number; version: number | null } | { ok: false; ms: number }> {
    const started = Date.now()
    try {
      const rows = await this.rows(await this.call(`${this.base}?id=eq.${this.row}&select=version`, { method: 'GET' }))
      const v = (rows[0] as { version?: unknown } | undefined)?.version
      return { ok: true, ms: Date.now() - started, version: typeof v === 'number' ? v : null }
    } catch {
      return { ok: false, ms: Date.now() - started }
    }
  }

  private async rows(res: Response): Promise<unknown[]> {
    if (!res.ok) throw new StoreUnavailableError()
    const body: unknown = await res.json().catch(() => null)
    if (!Array.isArray(body)) throw new StoreUnavailableError()
    return body
  }

  private async remoteVersion(): Promise<number | null> {
    const rows = await this.rows(await this.call(`${this.base}?id=eq.${this.row}&select=version`, { method: 'GET' }))
    const v = (rows[0] as { version?: unknown } | undefined)?.version
    return typeof v === 'number' ? v : rows.length === 0 ? null : Number(v)
  }

  /** Reads the whole row into the working copy. With no row yet, the working copy becomes the starting data, unsaved. */
  async reload(): Promise<void> {
    const rows = await this.rows(await this.call(`${this.base}?id=eq.${this.row}&select=version,data`, { method: 'GET' }))
    const row = rows[0] as { version?: unknown; data?: unknown } | undefined
    if (!row) {
      this.startFresh()
      return
    }
    if (!isSnapshot(row.data) || typeof row.version !== 'number') throw new StoreUnavailableError('Rândul din baza de date nu are forma așteptată.')
    restoreSnapshot(this.built, row.data)
    this.version = row.version
    this.baseline = JSON.stringify(takeSnapshot(this.built))
    this.dirty = false
    this.upgrade?.(this.store, this.clock())
  }

  private startFresh(): void {
    for (const n of COLLECTION_NAMES) this.built.maps[n].reset()
    this.built.events.length = 0
    this.seed(this.store, this.clock())
    this.version = 0
    this.baseline = null
    this.dirty = true
  }

  /** Loads the row when the working copy is missing or its version differs from the row's. Cheap when nothing changed: one small request. */
  async refresh(): Promise<void> {
    if (this.version < 0) return this.reload()
    const remote = await this.remoteVersion()
    if (remote === null) {
      if (this.version !== 0) this.startFresh() // the row was removed under us
      return
    }
    if (remote !== this.version) await this.reload()
  }

  /** One call to the archive table. It does not feed the health of the store (a missing archive is not a store that is down) and it never throws: it says how it went. */
  private async journalCall(url: string, init: RequestInit): Promise<{ ok: true; res: Response } | { ok: false; errorClass: 'timeout' | 'network' | 'server' | 'bad_request' }> {
    try {
      const res = await this.fetchImpl(url, { ...init, headers: { ...this.headers, ...(init.headers as Record<string, string> | undefined) }, signal: AbortSignal.timeout(this.journalCfg.timeoutMs) })
      return res.ok ? { ok: true, res } : { ok: false, errorClass: res.status >= 500 ? 'server' : 'bad_request' }
    } catch (e) {
      return { ok: false, errorClass: /timeout|abort/i.test((e as { name?: string } | null)?.name ?? '') ? 'timeout' : 'network' }
    }
  }

  /**
   * When the journal in the row is longer than `keep + slack`, copies its oldest events (at most `batch`) to the archive table and says how many, so the save
   * that follows can leave them out of the row. The copy comes first and the cut is made only if the copy went through: an entry is always in the row or in the
   * table, never in neither. Writing the same events twice is harmless (the table ignores a key it already has), which is what makes a retry, a second writer
   * and a save that then lost the race all safe. A table that is missing or does not answer changes nothing but a mark for the status page, and is left alone for a minute.
   */
  private async copyOldJournal(): Promise<{ count: number; gen: number; archived: number } | null> {
    const { keep, slack, batch, retryAfterMs } = this.journalCfg
    const events = this.built.events
    if (events.length <= keep + slack) return null
    const at = this.clock().getTime()
    if (at < this.journalRetryAt) return null
    const count = Math.min(events.length - keep, batch)
    const before = archiveOf(this.store)
    const gen = before.gen > 0 ? before.gen : newGeneration()
    const rows = events.slice(0, count).map((e, i) => ({ store_row: this.rowName, gen, seq: typeof e.seq === 'number' ? e.seq : before.archived + i + 1, id: e.id, event: e }))
    for (let from = 0; from < rows.length; from += 500) {
      const sent = await this.journalCall(`${this.journalBase}?on_conflict=store_row,gen,id`, {
        method: 'POST',
        headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
        body: JSON.stringify(rows.slice(from, from + 500)),
      })
      if (!sent.ok) {
        this.journalRetryAt = at + retryAfterMs
        this.observer?.journal?.({ ok: false, errorClass: sent.errorClass })
        return null
      }
    }
    this.observer?.journal?.({ ok: true })
    return { count, gen, archived: before.archived + count }
  }

  /** The events kept in the archive table for one generation, oldest first. */
  private async readArchive(gen: number): Promise<JournalEvent[]> {
    const refused = () => new StoreUnavailableError('Copia de siguranță nu a putut fi păstrată.')
    const PAGE = 1000
    const out: JournalEvent[] = []
    for (let offset = 0; ; offset += PAGE) {
      const got = await this.journalCall(`${this.journalBase}?store_row=eq.${this.row}&gen=eq.${gen}&select=event&order=seq.asc,id.asc&limit=${PAGE}&offset=${offset}`, { method: 'GET' })
      if (!got.ok) throw refused()
      const rows: unknown = await got.res.json().catch(() => null)
      if (!Array.isArray(rows)) throw refused()
      for (const r of rows as { event?: JournalEvent }[]) {
        if (typeof r.event?.id !== 'string') throw refused()
        out.push(r.event)
      }
      if (rows.length < PAGE) return out
    }
  }

  /**
   * The snapshot with the whole journal in it: the events kept in the archive table put back before the ones in the row, and the two counters that describe the
   * archive left out (a copy holds the journal itself, so a restore of it starts the archive over). A copy that cannot have the whole journal is refused.
   */
  private async withWholeJournal(snapshot: Snapshot): Promise<Snapshot> {
    const counters = (snapshot.collections.counters ?? []) as [string, number][]
    const state = archiveOf({ counters: new Map(counters) })
    const kept = counters.filter(([k]) => !ARCHIVE_COUNTERS.has(k))
    if (kept.length === counters.length && state.archived === 0) return snapshot
    let journal = snapshot.journal
    if (state.archived > 0) {
      const old = await this.readArchive(state.gen)
      const ids = new Set(old.map((e) => e.id))
      if (ids.size < state.archived) throw new StoreUnavailableError('Copia de siguranță nu a putut fi păstrată.')
      journal = [...old, ...snapshot.journal.filter((e) => !ids.has(e.id))]
    }
    return { ...snapshot, journal, collections: { ...snapshot.collections, counters: kept } }
  }

  /** Writes the working copy if anything changed. `conflict`: the row moved on since we read it; nothing was written. */
  async commit(): Promise<CommitResult> {
    if (!this.dirty) return 'clean'
    let data = JSON.stringify(takeSnapshot(this.built))
    if (data === this.baseline) {
      this.dirty = false
      return 'clean'
    }
    // the oldest events go to the archive table first; the row then leaves them out and says how many are there
    const cut = await this.copyOldJournal()
    if (cut) {
      const snap = takeSnapshot(this.built)
      const counters = new Map((snap.collections.counters ?? []) as [string, number][])
      counters.set(GEN_COUNTER, cut.gen)
      counters.set(ARCHIVED_COUNTER, cut.archived)
      data = JSON.stringify({ ...snap, collections: { ...snap.collections, counters: [...counters] }, journal: snap.journal.slice(cut.count) })
    }
    const from = Math.max(this.version, 0)
    const next = from + 1
    const body = `{"id":${JSON.stringify(decodeURIComponent(this.row))},"version":${next},"data":${data}}`
    if (from === 0) {
      const res = await this.call(this.base, { method: 'POST', headers: { Prefer: 'return=minimal' }, body })
      if (res.status === 409) return 'conflict'
      if (!res.ok) throw new StoreUnavailableError()
    } else {
      const res = await this.call(`${this.base}?id=eq.${this.row}&version=eq.${from}&select=version`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: `{"version":${next},"data":${data}}` })
      if ((await this.rows(res)).length === 0) return 'conflict'
    }
    if (cut) {
      // the row now leaves them out, so the working copy does too
      this.built.events.splice(0, cut.count)
      this.built.maps.counters.load([
        [GEN_COUNTER, cut.gen],
        [ARCHIVED_COUNTER, cut.archived],
      ])
    }
    this.version = next
    this.baseline = data
    this.dirty = false
    this.observer?.wrote()
    return 'saved'
  }

  /** Forget the working copy: the next request loads it again. Used when a request failed half way. */
  discard(): void {
    this.version = -1
    this.baseline = null
    this.dirty = false
  }

  /** One at a time: requests on this instance take turns, so they never see each other's half-done work. */
  private exclusive<T>(job: () => Promise<T>): Promise<T> {
    const run = this.tail.then(job, job)
    this.tail = run.catch(() => undefined)
    return run
  }

  /**
   * Copies of the row, kept as rows of the same table named `backup:<row>:<id>`: the newest three. A copy that cannot be kept rejects, and whoever asked
   * (the reset) does nothing. Never touches the row itself.
   */
  readonly backups: BackupStore = {
    save: async (live: Snapshot, by: string, now: Date): Promise<BackupMeta> => {
      const prefix = `backup:${this.rowName}:`
      const snapshot = await this.withWholeJournal(live)
      const json = JSON.stringify(snapshot)
      for (let n = 0; n < 5; n++) {
        const meta = describe(snapshot, by, now, idOf(now, n), json.length)
        const res = await this.call(this.base, { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ id: `${prefix}${meta.id}`, version: 1, data: { meta, snapshot } }) })
        if (res.status === 409) continue
        if (!res.ok) throw new StoreUnavailableError('Copia de siguranță nu a putut fi păstrată.')
        // the oldest beyond the newest three are removed; a failure to remove one is not worth failing the copy that was kept
        for (const old of (await this.backups.list()).slice(KEEP_BACKUPS)) await this.call(`${this.base}?id=eq.${encodeURIComponent(`${prefix}${old.id}`)}`, { method: 'DELETE' }).catch(() => undefined)
        return meta
      }
      throw new StoreUnavailableError('Copia de siguranță nu a putut fi păstrată.')
    },
    list: async (): Promise<BackupMeta[]> => {
      const prefix = `backup:${this.rowName}:`
      const rows = (await this.rows(await this.call(`${this.base}?id=like.${encodeURIComponent(prefix)}*&select=id,meta:data-%3Emeta`, { method: 'GET' }))) as { id?: string; meta?: BackupMeta }[]
      return rows.filter((r): r is { id: string; meta: BackupMeta } => typeof r.id === 'string' && !!r.meta).map((r) => r.meta).sort((a, b) => b.id.localeCompare(a.id))
    },
    latest: async (): Promise<Backup | null> => {
      const first = (await this.backups.list())[0]
      if (!first) return null
      const rows = (await this.rows(await this.call(`${this.base}?id=eq.${encodeURIComponent(`backup:${this.rowName}:${first.id}`)}&select=data`, { method: 'GET' }))) as { data?: { meta?: BackupMeta; snapshot?: unknown } }[]
      const data = rows[0]?.data
      return data?.meta && isSnapshot(data.snapshot) ? { meta: data.meta, snapshot: data.snapshot } : null
    },
  }

  /** Brings the working copy up to date and returns it, for a page that only reads. */
  read(): Promise<Store> {
    return this.exclusive(async () => {
      await this.refresh()
      return this.store
    })
  }

  /** Saves what a read-only request happened to change (an offer shown). A conflict is not worth an error here: it is dropped and reloaded next time. */
  flush(options: { drop?: boolean } = {}): Promise<void> {
    return this.exclusive(async () => {
      try {
        if (options.drop) return this.discard() // read-only mode: what a page happened to write is not saved
        if ((await this.commit()) === 'conflict') this.discard()
      } catch {
        this.discard()
      }
    })
  }

  /**
   * Runs one request against the store: refresh, `job`, save. On a version conflict the copy is reloaded and the job
   * runs once more; a second conflict throws `StoreConflictError` and nothing is overwritten. If the job throws, its
   * changes are dropped, except for the errors Next.js uses to redirect.
   */
  run<T>(job: (store: Store) => Promise<T> | T, options: RunOptions = {}): Promise<T> {
    return this.exclusive(async () => {
      await this.refresh()
      for (let attempt = 0; attempt < 2; attempt++) {
        let outcome: { ok: true; value: T } | { ok: false; error: unknown }
        try {
          outcome = { ok: true, value: await job(this.store) }
        } catch (error) {
          if (!isControlFlow(error)) {
            this.discard()
            throw error
          }
          outcome = { ok: false, error }
        }
        // read-only mode: a session that may not write has its changes thrown away, not saved
        if (this.dirty && options.denyWrites && (await options.denyWrites())) {
          if (JSON.stringify(takeSnapshot(this.built)) !== this.baseline) {
            this.discard()
            throw new ReadOnlyError()
          }
          this.dirty = false
        }
        let result: CommitResult
        try {
          result = await this.commit()
        } catch (error) {
          this.discard()
          throw error
        }
        if (result !== 'conflict') {
          if (outcome.ok) return outcome.value
          throw outcome.error
        }
        if (attempt === 0) {
          try {
            await this.reload()
          } catch (error) {
            this.discard()
            throw error
          }
        }
      }
      this.discard()
      throw new StoreConflictError()
    })
  }
}
