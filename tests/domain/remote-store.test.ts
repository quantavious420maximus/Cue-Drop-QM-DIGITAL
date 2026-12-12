import { describe, expect, it } from 'vitest'
import { createSeededStore, seedEverything } from '../../src/domain/demo-data'
import { RemoteStore, remoteConfigFromEnv, StoreConflictError, StoreUnavailableError } from '../../src/domain/remote-store'
import { isSnapshot } from '../../src/domain/snapshot'
import type { Store } from '../../src/domain/store'
import { fakeSupabase, type Row } from './fake-supabase'

const NOW = new Date('2026-11-26T12:00:00Z')
const URL_ = 'https://proiect.supabase.co'
const KEY = 'cheia-service-role-de-proba'

const seed = (store: Store, now: Date) => {
  createSeededStore(store, now)
  seedEverything(store, now)
}
const instance = (api: ReturnType<typeof fakeSupabase>) => new RemoteStore({ url: URL_, key: KEY, fetch: api.fetch }, seed, () => NOW)
const rulesOf = (store: Store) => store.rules.size
const addRule = (store: Store, id: string) =>
  store.rules.set(id, { id, key: 'other.test', statement: id, value: '1', valid_from: null, valid_to: null, document: 'Test', source_sentence: 's', confirmed_by: 'test' })

describe('stocarea la distanță: încărcare și salvare', () => {
  it('fără rând în tabel pornește de la datele de început și le salvează ca versiunea 1, printr-un insert', async () => {
    const api = fakeSupabase()
    const remote = instance(api)
    const result = await remote.run((store) => store.products.size)
    expect(result).toBeGreaterThan(20)
    expect(api.row?.version).toBe(1)
    expect(isSnapshot(api.row?.data)).toBe(true)
    expect(api.calls.filter((c) => c.method === 'POST')).toHaveLength(1)
    expect(remote.localVersion).toBe(1)
    expect(remote.hasUnsavedChanges).toBe(false)
  })

  it('o instanță nouă încarcă rândul și vede aceleași date, cu cheia trimisă ca antet și nu în adresă', async () => {
    const api = fakeSupabase()
    const first = instance(api)
    await first.run((store) => addRule(store, 'rule:a'))
    const second = instance(api)
    expect(await second.run((store) => store.rules.has('rule:a'))).toBe(true)
    expect(second.localVersion).toBe(1)
    for (const c of api.calls) {
      expect(c.url).not.toContain(KEY)
      expect(c.headers.apikey).toBe(KEY)
      expect(c.headers.Authorization).toBe(`Bearer ${KEY}`)
    }
  })

  it('când versiunea locală e la zi, o cerere costă doar verificarea versiunii; când rândul e mai nou, se reîncarcă', async () => {
    const api = fakeSupabase()
    const a = instance(api)
    const b = instance(api)
    await a.run((store) => addRule(store, 'rule:a')) // the first save creates version 1
    await b.run(() => 0) // loads version 1
    const before = api.calls.length
    await b.run(() => 0)
    const made = api.calls.slice(before)
    expect(made).toHaveLength(1)
    expect(made[0].url).toContain('select=version')
    expect(made[0].url).not.toContain('data')

    await a.run((store) => addRule(store, 'rule:b')) // version 2
    expect(await b.run((store) => store.rules.has('rule:b'))).toBe(true)
    expect(b.localVersion).toBe(2)
  })

  it('o cerere care nu schimbă nimic nu scrie; una care schimbă scrie cu versiunea veche în condiție și crește versiunea cu 1', async () => {
    const api = fakeSupabase()
    const remote = instance(api)
    await remote.run(() => 0)
    const writes = () => api.calls.filter((c) => c.method !== 'GET').length
    const afterFirst = writes()
    await remote.run((store) => store.products.size)
    expect(writes()).toBe(afterFirst)
    await remote.run((store) => addRule(store, 'rule:x'))
    const patch = api.calls.filter((c) => c.method === 'PATCH')
    expect(patch).toHaveLength(1)
    expect(patch[0].url).toContain('version=eq.1')
    expect(JSON.parse(patch[0].body as string).version).toBe(2)
    expect(api.row?.version).toBe(2)
    // reading the same data again, even a „change” to an equal value, writes nothing
    await remote.run((store) => {
      const rule = store.rules.get('rule:x')
      if (rule) store.rules.set('rule:x', { ...rule })
    })
    expect(api.row?.version).toBe(2)
  })

  it('cererile de pe aceeași instanță se așază la coadă și se salvează amândouă', async () => {
    const api = fakeSupabase()
    const remote = instance(api)
    await Promise.all([remote.run((s) => addRule(s, 'rule:1')), remote.run((s) => addRule(s, 'rule:2')), remote.run((s) => addRule(s, 'rule:3'))])
    expect(api.row?.version).toBe(3)
    const fresh = instance(api)
    expect(await fresh.run((s) => ['rule:1', 'rule:2', 'rule:3'].every((id) => s.rules.has(id)))).toBe(true)
  })
})

describe('stocarea la distanță: conflicte', () => {
  it('un conflict reîncarcă și reia cererea o dată: prima încercare e refuzată de rând, a doua vede schimbarea celuilalt și reușește', async () => {
    const api = fakeSupabase()
    const mine = instance(api)
    await mine.run(() => 0)
    let runs = 0
    let bumped = false
    api.hooks.beforePatch = () => {
      if (bumped) return
      bumped = true
      // a second writer got there first: the row moves to version 3
      const row = api.row as Row
      const data = JSON.parse(JSON.stringify(row.data)) as { collections: Record<string, [string, unknown][]> }
      data.collections.rules.push(['rule:other', { id: 'rule:other', key: 'other.test', statement: 'o', value: '1', valid_from: null, valid_to: null, document: 'Test', source_sentence: 's', confirmed_by: 'x' }])
      api.row = { ...row, version: row.version + 1, data }
    }
    const result = await mine.run((s) => {
      runs++
      addRule(s, 'rule:mine')
      return s.rules.has('rule:other')
    })
    expect(runs).toBe(2)
    expect(result).toBe(true) // the second run saw the other writer's rule
    expect(api.row?.version).toBe(3)
    const saved = (api.row?.data as { collections: Record<string, [string, unknown][]> }).collections.rules.map(([id]) => id)
    expect(saved).toContain('rule:other')
    expect(saved).toContain('rule:mine')
  })

  it('un al doilea conflict dă o eroare clară și nu suprascrie nimic', async () => {
    const api = fakeSupabase()
    const mine = instance(api)
    await mine.run(() => 0)
    api.hooks.beforePatch = () => {
      // every time we try to write, somebody else has just written
      const row = api.row as Row
      api.row = { ...row, version: row.version + 1 }
    }
    const before = JSON.stringify(api.row?.data)
    let runs = 0
    const attempt = mine.run((s) => {
      runs++
      addRule(s, 'rule:mine')
    })
    await expect(attempt).rejects.toBeInstanceOf(StoreConflictError)
    await expect(attempt).rejects.toThrow(/nu a fost salvată/)
    expect(runs).toBe(2)
    expect(JSON.stringify(api.row?.data)).toBe(before) // our rule never reached the row
    expect(api.row?.version).toBe(3)
    // the working copy was dropped, so the next request starts from the row
    expect(mine.localVersion).toBe(-1)
    api.hooks.beforePatch = undefined
    expect(await mine.run((s) => s.rules.has('rule:mine'))).toBe(false)
  })

  it('doi care pornesc odată fără niciun rând: unul inserează, celălalt primește 409 și reia pe rândul lui', async () => {
    const api = fakeSupabase()
    const a = instance(api)
    const b = instance(api)
    await Promise.all([a.run((s) => addRule(s, 'rule:a')), b.run((s) => addRule(s, 'rule:b'))])
    const check = instance(api)
    expect(await check.run((s) => s.rules.has('rule:a') && s.rules.has('rule:b'))).toBe(true)
    expect(api.calls.filter((c) => c.method === 'POST').length).toBeGreaterThanOrEqual(1)
  })
})

describe('stocarea la distanță: erori', () => {
  it('o cerere care aruncă nu salvează nimic și copia de lucru se aruncă', async () => {
    const api = fakeSupabase()
    const remote = instance(api)
    await remote.run(() => 0)
    const version = api.row?.version
    await expect(remote.run((s) => { addRule(s, 'rule:half'); throw new Error('a căzut') })).rejects.toThrow('a căzut')
    expect(api.row?.version).toBe(version)
    expect(remote.localVersion).toBe(-1)
    expect(await remote.run((s) => s.rules.has('rule:half'))).toBe(false)
  })

  it('o redirecționare din Next (acțiune reușită) își păstrează schimbările și își redă eroarea', async () => {
    const api = fakeSupabase()
    const remote = instance(api)
    const redirect = Object.assign(new Error('NEXT_REDIRECT'), { digest: 'NEXT_REDIRECT;replace;/comanda/1;307;' })
    await expect(remote.run((s) => { addRule(s, 'rule:kept'); throw redirect })).rejects.toBe(redirect)
    expect((api.row?.data as { collections: Record<string, [string, unknown][]> }).collections.rules.map(([id]) => id)).toContain('rule:kept')
  })

  it('o rețea căzută sau un răspuns 500 dă StoreUnavailableError, fără cheia în mesaj', async () => {
    const api = fakeSupabase()
    const remote = instance(api)
    api.hooks.failWith = () => new Error(`connect ECONNREFUSED ${URL_} ${KEY}`)
    const down = await remote.run(() => 0).catch((e: unknown) => e)
    expect(down).toBeInstanceOf(StoreUnavailableError)
    expect((down as Error).message).not.toContain(KEY)
    api.hooks.failWith = () => new Response(JSON.stringify({ message: `secret ${KEY}` }), { status: 500 })
    const bad = await remote.run(() => 0).catch((e: unknown) => e)
    expect(bad).toBeInstanceOf(StoreUnavailableError)
    expect((bad as Error).message).not.toContain(KEY)
    api.hooks.failWith = () => new Response('nu e json', { status: 200 })
    expect(await remote.run(() => 0).catch((e: unknown) => e)).toBeInstanceOf(StoreUnavailableError)
  })

  it('un rând cu o formă greșită nu se încarcă peste datele locale', async () => {
    const api = fakeSupabase()
    api.row = { id: 'main', version: 5, data: { nu: 'un snapshot' } }
    expect(await instance(api).run(() => 0).catch((e: unknown) => e)).toBeInstanceOf(StoreUnavailableError)
  })

  it('read() aduce la zi fără să scrie, iar flush() salvează ce a schimbat o pagină (o ofertă arătată); un conflict acolo nu dă eroare', async () => {
    const api = fakeSupabase()
    const remote = instance(api)
    const store = await remote.read()
    expect(store.products.size).toBeGreaterThan(20)
    expect(api.calls.filter((c) => c.method !== 'GET')).toHaveLength(0)
    addRule(store, 'rule:shown')
    expect(remote.hasUnsavedChanges).toBe(true)
    await remote.flush()
    expect(api.row?.version).toBe(1)
    const other = instance(api)
    await other.run((s) => addRule(s, 'rule:other'))
    addRule(remote.store, 'rule:late')
    await expect(remote.flush()).resolves.toBeUndefined()
    expect(remote.localVersion).toBe(-1)
  })
})

describe('configurare', () => {
  it('SCENA_STORE=supabase cere ambele variabile; altfel nu se folosește stocarea la distanță', () => {
    expect(remoteConfigFromEnv({})).toBeNull()
    expect(remoteConfigFromEnv({ SCENA_STORE: 'file' })).toBeNull()
    expect(() => remoteConfigFromEnv({ SCENA_STORE: 'supabase' })).toThrow(StoreUnavailableError)
    expect(() => remoteConfigFromEnv({ SCENA_STORE: 'supabase', SUPABASE_URL: URL_ })).toThrow(/SUPABASE_SERVICE_ROLE_KEY/)
    expect(remoteConfigFromEnv({ SCENA_STORE: ' Supabase ', SUPABASE_URL: URL_, SUPABASE_SERVICE_ROLE_KEY: KEY })).toEqual({ url: URL_, key: KEY, rowId: 'main' })
  })

  it('adresa trebuie să fie https (http doar pe localhost)', () => {
    const make = (url: string) => new RemoteStore({ url, key: KEY }, seed)
    expect(() => make('http://proiect.supabase.co')).toThrow(/https/)
    expect(() => make('not a url')).toThrow()
    expect(() => make('http://localhost:54321')).not.toThrow()
    expect(() => make('https://proiect.supabase.co/')).not.toThrow()
  })

  it('rulesOf funcționează ca martor al seed-ului', () => {
    expect(rulesOf(createSeededStore())).toBeGreaterThan(0)
  })
})
