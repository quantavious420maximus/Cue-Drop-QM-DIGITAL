import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { createSeededStore, seedEverything } from '../../src/domain/demo-data'
import { append, journalSize } from '../../src/domain/journal'
import { ARCHIVE_COUNTERS, ARCHIVED_COUNTER, GEN_COUNTER, JOURNAL_KEEP, parseJournalKeep } from '../../src/domain/journal-archive'
import { RemoteStore, remoteConfigFromEnv, StoreUnavailableError, type JournalConfig, type StoreObserver } from '../../src/domain/remote-store'
import { previewReset, resetDemoData } from '../../src/domain/reset'
import { isSnapshot, restoreInto, snapshotOf, type Snapshot } from '../../src/domain/snapshot'
import type { Store } from '../../src/domain/store'
import type { JournalEvent } from '../../src/domain/types'
import { buildStatus, briefLevel } from '../../src/lib/ops-status'
import { recordJournal, resetRuntime } from '../../src/lib/ops-runtime'
import { fakeSupabaseWithJournal } from '../domain/fake-journal-supabase'

const URL_ = 'https://proiect.supabase.co'
const KEY = 'cheia-service-role-de-proba'
const T0 = new Date('2026-12-12T10:00:00Z')

/** A tail of 100 with room for 20 more: the seeded history (about 400 events) is cut at the first save. */
const SMALL: JournalConfig = { keep: 100, slack: 20, retryAfterMs: 60_000 }

let seeded: string[] = []
let clockMs = T0.getTime()
const seed = (store: Store, now: Date) => {
  createSeededStore(store, now)
  seedEverything(store, now)
  seeded = store.journal.all().map((e) => e.id)
}

beforeEach(() => {
  clockMs = T0.getTime()
  seeded = []
  resetRuntime()
})

const make = (api: ReturnType<typeof fakeSupabaseWithJournal>, journal?: JournalConfig, extra: { rowId?: string; observe?: StoreObserver } = {}) =>
  new RemoteStore({ url: URL_, key: KEY, fetch: api.fetch, journal, ...extra }, seed, () => new Date(clockMs))

const rowData = (api: ReturnType<typeof fakeSupabaseWithJournal>, id = 'main'): Snapshot => {
  const data = api.rows.get(id)?.data
  if (!isSnapshot(data)) throw new Error('no row')
  return data
}
const counter = (snap: Snapshot, key: string): number | undefined => (snap.collections.counters as [string, number][]).find(([k]) => k === key)?.[1]

/** The journal as the app sees it as a whole: the archived events of the generation the row names, then the ones in the row. */
function whole(api: ReturnType<typeof fakeSupabaseWithJournal>, id = 'main'): JournalEvent[] {
  const snap = rowData(api, id)
  const gen = counter(snap, GEN_COUNTER)
  const old = gen ? api.generation(id, gen).map((r) => r.event as unknown as JournalEvent) : []
  const ids = new Set(old.map((e) => e.id))
  return [...old, ...snap.journal.filter((e) => !ids.has(e.id))]
}

const addEvents = (store: Store, n: number, tag: string) => {
  for (let i = 0; i < n; i++) append(store, { type: 'test.event', actor: null, subject: `${tag}-${i}`, data: { i }, synthetic: true }, new Date(clockMs))
}

describe('jurnalul scos din rând: un rând vechi, cu jurnalul înăuntru', () => {
  it('se încarcă la fel, se citește la fel și nu atinge tabelul cât jurnalul nu depășește limita', async () => {
    const api = fakeSupabaseWithJournal()
    const first = make(api) // the defaults: 5000 and 500
    await first.run((s) => s.products.size)
    const row = rowData(api)
    expect(row.journal.map((e) => e.id)).toEqual(seeded)
    expect(counter(row, GEN_COUNTER)).toBeUndefined()

    const second = make(api)
    const read = await second.read()
    expect(read.journal.all().map((e) => e.id)).toEqual(seeded)
    expect(journalSize(read)).toBe(seeded.length)
    await second.run((s) => addEvents(s, 3, 'a'))
    expect(rowData(api).journal).toHaveLength(seeded.length + 3)
    expect(api.journalCalls).toHaveLength(0)
    expect(api.table.size).toBe(0)
  })

  it('un rând vechi cu mai mult decât limita se taie la prima salvare, fără să piardă o intrare și în aceeași ordine', async () => {
    const api = fakeSupabaseWithJournal()
    await make(api).run((s) => addEvents(s, 600, 'old')) // an old row: 394 + 600 events, all inside
    const before = rowData(api).journal.map((e) => e.id)
    expect(before).toHaveLength(seeded.length + 600)

    const next = make(api, SMALL)
    await next.run((s) => s.products.size) // reads only: nothing is cut
    expect(rowData(api).journal.map((e) => e.id)).toEqual(before)
    await next.run((s) => addEvents(s, 1, 'one'))
    const row = rowData(api)
    expect(row.journal).toHaveLength(100)
    expect(counter(row, ARCHIVED_COUNTER)).toBe(before.length + 1 - 100)
    expect(whole(api).map((e) => e.id).slice(0, before.length)).toEqual(before)
    expect(whole(api)).toHaveLength(before.length + 1)
  })
})

describe('jurnalul scos din rând: tăierea', () => {
  it('mută cele mai vechi intrări în tabel, lasă în rând coada și păstrează ordinea; alt cititor vede aceeași mărime', async () => {
    const api = fakeSupabaseWithJournal()
    const a = make(api, SMALL)
    await a.run((s) => s.products.size)
    const row = rowData(api)
    const archived = seeded.length - 100
    expect(row.journal.map((e) => e.id)).toEqual(seeded.slice(-100))
    expect(counter(row, ARCHIVED_COUNTER)).toBe(archived)
    const gen = counter(row, GEN_COUNTER) ?? 0
    expect(gen).toBeGreaterThan(0)
    expect(api.generation('main', gen).map((r) => r.id)).toEqual(seeded.slice(0, archived))
    expect(a.store.journal.all()).toHaveLength(100)
    expect(whole(api).map((e) => e.id)).toEqual(seeded)
    expect(JSON.stringify(row).length).toBeLessThan(JSON.stringify({ ...row, journal: whole(api) }).length)

    const b = make(api, SMALL)
    const read = await b.read()
    expect(read.journal.all()).toHaveLength(100)
    expect(journalSize(read)).toBe(seeded.length)
  })

  it('nu taie nimic cât rândul e sub limită plus rezerva', async () => {
    const api = fakeSupabaseWithJournal()
    await make(api, { keep: 300, slack: 200 }).run((s) => s.products.size)
    expect(rowData(api).journal).toHaveLength(seeded.length)
    expect(api.journalCalls).toHaveLength(0)
  })

  it('tabelul se scrie cu on_conflict și ignore-duplicates, doar cu POST: nicio actualizare, nicio ștergere', async () => {
    const api = fakeSupabaseWithJournal()
    await make(api, SMALL).run((s) => s.products.size)
    expect(api.journalCalls.length).toBeGreaterThan(0)
    expect(api.journalCalls.every((c) => c.method === 'POST')).toBe(true)
    expect(api.journalCalls.every((c) => c.url.includes('on_conflict=store_row,gen,id'))).toBe(true)
  })

  it('aceleași intrări trimise a doua oară (o salvare pierdută la concurență) nu se dublează', async () => {
    const api = fakeSupabaseWithJournal()
    const remote = make(api, SMALL)
    // the row moves on under us between the copy and the save: the copy is made, the save is refused, and the retry copies the same events again
    let once = true
    api.base.hooks.beforePatch = () => {
      if (once && api.rows.get('main')) {
        once = false
        const r = api.rows.get('main')!
        api.rows.set('main', { ...r, version: r.version + 1 })
      }
    }
    await remote.run((s) => s.products.size)
    await remote.run((s) => addEvents(s, 1, 'x'))
    const gen = counter(rowData(api), GEN_COUNTER) ?? 0
    const ids = api.generation('main', gen).map((r) => r.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(whole(api).map((e) => e.id).slice(0, seeded.length)).toEqual(seeded)
  })
})

describe('jurnalul scos din rând: tabelul lipsește sau nu răspunde', () => {
  it('tabel inexistent: pagina merge, jurnalul rămâne întreg în rând, se marchează, se reîncearcă după un minut și atunci tăie', async () => {
    const api = fakeSupabaseWithJournal()
    api.hooks.missing = true
    const seen: unknown[] = []
    const remote = make(api, SMALL, { observe: { ok: () => undefined, fail: () => undefined, wrote: () => undefined, journal: (o) => void seen.push(o) } })
    await expect(remote.run((s) => s.products.size)).resolves.toBeGreaterThan(20)
    expect(rowData(api).journal.map((e) => e.id)).toEqual(seeded) // nothing lost, nothing cut
    expect(seen).toEqual([{ ok: false, errorClass: 'bad_request' }])
    expect(api.table.size).toBe(0)

    const calls = api.journalCalls.length
    await remote.run((s) => addEvents(s, 1, 'a')) // within the minute: the table is left alone
    expect(api.journalCalls).toHaveLength(calls)
    expect(rowData(api).journal).toHaveLength(seeded.length + 1)

    clockMs += 61_000
    api.hooks.missing = false // the SQL was run in the meantime
    await remote.run((s) => addEvents(s, 1, 'b'))
    expect(seen.at(-1)).toEqual({ ok: true })
    expect(rowData(api).journal).toHaveLength(100)
    const all = whole(api)
    expect(all.map((e) => e.id).slice(0, seeded.length)).toEqual(seeded)
    expect(all).toHaveLength(seeded.length + 2)
  })

  it('o scriere care cade la jumătate: nimic nu se taie, nimic nu se pierde, ordinea rămâne, iar la reîncercare se termină', async () => {
    const api = fakeSupabaseWithJournal()
    await make(api).run((s) => addEvents(s, 1000, 'big')) // 1394 events inside, in 3 batches of 500 when they move
    const before = rowData(api).journal.map((e) => e.id)
    api.hooks.failPost = (n) => n === 2
    const remote = make(api, SMALL)
    await remote.run((s) => addEvents(s, 1, 'trigger'))
    expect(rowData(api).journal.map((e) => e.id).slice(0, before.length)).toEqual(before) // not cut
    expect(rowData(api).journal).toHaveLength(before.length + 1)
    expect(api.table.size).toBe(500) // the first batch went through and stays

    clockMs += 61_000
    await remote.run((s) => addEvents(s, 1, 'again'))
    const row = rowData(api)
    expect(row.journal).toHaveLength(100)
    const all = whole(api).map((e) => e.id)
    expect(all.slice(0, before.length)).toEqual(before)
    expect(new Set(all).size).toBe(all.length)
    expect(all).toHaveLength(before.length + 2)
    const gen = counter(row, GEN_COUNTER) ?? 0
    const keys = api.generation('main', gen).map((r) => r.id)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('un timeout al tabelului nu blochează pagina', async () => {
    const api = fakeSupabaseWithJournal()
    const slow = api.fetch
    const remote = new RemoteStore(
      { url: URL_, key: KEY, journal: { ...SMALL, timeoutMs: 20 }, fetch: (u, init) => (u.includes('/scena_journal') ? new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error('t'), { name: 'TimeoutError' })), 5)) : slow(u, init)) },
      seed,
      () => new Date(clockMs),
    )
    await expect(remote.run((s) => s.products.size)).resolves.toBeGreaterThan(20)
    expect(rowData(api).journal.map((e) => e.id)).toEqual(seeded)
  })
})

describe('jurnalul scos din rând: doi scriitori deodată', () => {
  it('două instanțe care adaugă și taie în același timp: nicio intrare dublată sau pierdută, ordinea e a numerelor', async () => {
    const api = fakeSupabaseWithJournal()
    const a = make(api, SMALL)
    const b = make(api, SMALL)
    await a.run((s) => s.products.size) // the first cut
    await Promise.all([a.run((s) => addEvents(s, 30, 'a')), b.run((s) => addEvents(s, 30, 'b'))])
    const all = whole(api)
    const ids = all.map((e) => e.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.slice(0, seeded.length)).toEqual(seeded)
    expect(all).toHaveLength(seeded.length + 60) // both jobs ran once each on top of the other's save
    const seqs = all.map((e) => e.seq)
    expect(seqs).toEqual([...seqs].sort((x, y) => x - y))
    expect(new Set(seqs).size).toBe(seqs.length)
    expect(counter(rowData(api), ARCHIVED_COUNTER)).toBe(all.length - rowData(api).journal.length)
  })
})

describe('jurnalul scos din rând: copia, readucerea și resetul păstrează tot jurnalul', () => {
  it('copia de siguranță are tot jurnalul (și nu poartă contoarele arhivei); readucerea îl pune la loc fără să atingă rândurile vechi din tabel', async () => {
    const api = fakeSupabaseWithJournal()
    const remote = make(api, SMALL)
    await remote.run((s) => s.products.size)
    const gen1 = counter(rowData(api), GEN_COUNTER) ?? 0
    const rowsOfGen1 = api.generation('main', gen1).length
    expect(rowsOfGen1).toBe(seeded.length - 100)

    const meta = await remote.run((s) => remote.backups.save(snapshotOf(s), 'owner', T0))
    const saved = await remote.backups.latest()
    expect(saved?.meta.id).toBe(meta.id)
    expect(saved?.snapshot.journal.map((e) => e.id)).toEqual(seeded)
    expect(meta.journal).toBe(seeded.length)
    const keys = (saved?.snapshot.collections.counters as [string, number][]).map(([k]) => k)
    expect(keys.some((k) => ARCHIVE_COUNTERS.has(k))).toBe(false)
    expect(keys).toContain('journal_seq')

    // change things, then bring the copy back
    await remote.run((s) => addEvents(s, 5, 'after'))
    await remote.run((s) => restoreInto(s, saved!.snapshot))
    const row = rowData(api)
    expect(row.journal.length).toBeLessThanOrEqual(120)
    const gen2 = counter(row, GEN_COUNTER) ?? 0
    expect(gen2).toBeGreaterThan(0)
    expect(gen2).not.toBe(gen1)
    expect(whole(api).map((e) => e.id)).toEqual(seeded)
    expect(api.generation('main', gen1)).toHaveLength(rowsOfGen1) // the old generation is untouched
  })

  it('o copie care nu poate avea tot jurnalul (tabelul nu răspunde) se refuză: resetul nu s-ar face', async () => {
    const api = fakeSupabaseWithJournal()
    const remote = make(api, SMALL)
    await remote.run((s) => s.products.size)
    api.hooks.missing = true
    await expect(remote.run((s) => remote.backups.save(snapshotOf(s), 'owner', T0))).rejects.toBeInstanceOf(StoreUnavailableError)
    expect([...api.rows.keys()].filter((k) => k.startsWith('backup:'))).toHaveLength(0)
  })

  it('pornește de la zero: contoarele arhivei dispar, jurnalul vechi nu se mai citește, următoarea tăiere pornește o generație nouă', async () => {
    const api = fakeSupabaseWithJournal()
    const remote = make(api, SMALL)
    await remote.run((s) => s.products.size)
    const gen1 = counter(rowData(api), GEN_COUNTER) ?? 0
    const rowsOfGen1 = api.generation('main', gen1).length
    await remote.run((s) => {
      resetDemoData(s, T0)
    })
    const row = rowData(api)
    const gen2 = counter(row, GEN_COUNTER) ?? 0
    expect(gen2).toBeGreaterThan(0)
    expect(gen2).not.toBe(gen1)
    expect(api.generation('main', gen1)).toHaveLength(rowsOfGen1) // append only: nothing deleted
    expect(whole(api)).toHaveLength(seeded.length) // the starting journal, whole, and none of the old one
    expect(whole(api).every((e) => !api.generation('main', gen1).some((r) => r.id === e.id))).toBe(true)
  })

  it('previzualizarea resetului numără tot jurnalul și nu arată contoarele arhivei ca date de șters', async () => {
    const api = fakeSupabaseWithJournal()
    const remote = make(api, SMALL)
    await remote.run((s) => s.products.size)
    const preview = await remote.run((s) => previewReset(s, T0))
    expect(preview.journal.now).toBe(seeded.length)
    expect(preview.rows.some((r) => r.group === 'counters')).toBe(false)
    expect(preview.clean).toBe(false)
  })
})

describe('jurnalul scos din rând: starea pe pagină', () => {
  const input = (store: Store) => ({ store, backend: 'supabase' as const, row: 'main', version: 1, health: { ok: true, ms: 1 }, keys: { anthropic: false, elevenlabs: false }, backups: [], now: T0 })

  it('fără nicio mutare: idle; după mutare: ok cu numărul; tabel căzut: fallback și galben', async () => {
    const api = fakeSupabaseWithJournal()
    const remote = make(api, SMALL, { observe: { ok: () => undefined, fail: () => undefined, wrote: () => undefined, journal: (o) => recordJournal(o.ok ? o : o, T0) } })
    api.hooks.missing = true
    await remote.run((s) => s.products.size)
    const bad = buildStatus(input(remote.store))
    expect(bad.store.journal_archive).toMatchObject({ archived: 0, state: 'fallback', error_class: 'bad_request' })
    expect(bad.store.journal).toBe(seeded.length)
    expect(bad.level).toBe('amber')
    expect(briefLevel(T0).reasons).toContain('failing:journal')

    clockMs += 61_000
    api.hooks.missing = false
    await remote.run((s) => addEvents(s, 1, 'x'))
    const good = buildStatus({ ...input(remote.store), now: new Date(T0.getTime() + 5_000) })
    expect(good.store.journal_archive.state).toBe('ok')
    expect(good.store.journal_archive.archived).toBe(seeded.length + 1 - 100)
    expect(good.store.journal).toBe(seeded.length + 1)
  })

  it('un magazin cu tot jurnalul în rând e idle', () => {
    const store = createSeededStore()
    expect(buildStatus({ ...input(store), backend: 'memory' }).store.journal_archive).toEqual({ archived: 0, state: 'idle', last_fail_at: null, error_class: null })
  })
})

describe('jurnalul scos din rând: configurarea', () => {
  it('SCENA_JOURNAL_KEEP: gol sau greșit e valoarea implicită, un număr de la 1000 în sus se ia', () => {
    expect(parseJournalKeep(undefined)).toBe(JOURNAL_KEEP)
    expect(parseJournalKeep('')).toBe(JOURNAL_KEEP)
    expect(parseJournalKeep('abc')).toBe(JOURNAL_KEEP)
    expect(parseJournalKeep('999')).toBe(JOURNAL_KEEP)
    expect(parseJournalKeep('2.5')).toBe(JOURNAL_KEEP)
    expect(parseJournalKeep(' 1500 ')).toBe(1500)
  })

  it('fără variabilă, configurația e cea de până acum (fără niciun câmp nou)', () => {
    const base = { SCENA_STORE: 'supabase', SUPABASE_URL: URL_, SUPABASE_SERVICE_ROLE_KEY: KEY }
    expect(remoteConfigFromEnv(base)).toEqual({ url: URL_, key: KEY, rowId: 'main' })
    expect(remoteConfigFromEnv({ ...base, SCENA_JOURNAL_KEEP: '' })).toEqual({ url: URL_, key: KEY, rowId: 'main' })
    expect(remoteConfigFromEnv({ ...base, SCENA_JOURNAL_KEEP: '2000' })?.journal).toEqual({ keep: 2000 })
  })
})

describe('supabase/scena_journal.sql', () => {
  const sql = readFileSync('supabase/scena_journal.sql', 'utf8')
  const live = sql.split('\n').filter((l) => !l.trimStart().startsWith('--')).join('\n').toLowerCase()

  it('se poate rula de oricâte ori: tabel, index, politici și copierea sunt idempotente', () => {
    expect(live).toContain('create table if not exists public.scena_journal')
    expect(live).toContain('create index if not exists')
    expect(live).toContain('drop policy if exists scena_journal_insert')
    expect(live).toContain('drop policy if exists scena_journal_select')
    expect(live).toMatch(/insert into public\.scena_journal[\s\S]*on conflict do nothing;/)
    expect(live).toContain('primary key (store_row, gen, id)')
  })

  it('doar adăugare: nicio actualizare, nicio ștergere, nicio politică și niciun grant pentru ele', () => {
    expect(live).not.toMatch(/\b(update|delete|truncate|drop table|alter table public\.scena_journal drop)\b/)
    expect(live).not.toMatch(/for (update|delete|all)/)
    expect(live).toContain('grant select, insert on table public.scena_journal to anon, authenticated')
    expect(live).toContain('enable row level security')
    expect(live).toContain('public.scena_key_ok()')
  })

  it('copierea din rând lasă rândul neatins și nu ia copiile de siguranță', () => {
    expect(live).not.toMatch(/(update|delete from|insert into) public\.scena_store/)
    expect(live).toContain("s.id not like 'backup:%'")
  })
})
