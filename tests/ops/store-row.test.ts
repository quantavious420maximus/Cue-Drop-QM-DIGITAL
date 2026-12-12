import { describe, expect, it } from 'vitest'
import { createSeededStore, seedEverything } from '../../src/domain/demo-data'
import { DEFAULT_ROW, parseStoreRow, RemoteStore, remoteConfigFromEnv, StoreUnavailableError } from '../../src/domain/remote-store'
import type { Store } from '../../src/domain/store'
import { fakeSupabase } from '../domain/fake-supabase'

const seed = (store: Store, now: Date) => {
  createSeededStore(store, now)
  seedEverything(store, now)
}
const NOW = new Date('2026-12-12T16:00:00Z')
const BASE = { SCENA_STORE: 'supabase', SUPABASE_URL: 'https://proiect.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'cheie-de-proba' }

describe('SCENA_STORE_ROW', () => {
  it('fără valoare rămâne `main`, ca până acum', () => {
    expect(parseStoreRow(undefined)).toBe(DEFAULT_ROW)
    expect(parseStoreRow('   ')).toBe('main')
    expect(remoteConfigFromEnv(BASE)?.rowId).toBe('main')
  })

  it('primește litere mici, cifre, - și _', () => {
    for (const ok of ['stage', 'jury', 'scena-2027', 'a_b', '0', 'x'.repeat(32)]) expect(parseStoreRow(ok)).toBe(ok)
    expect(remoteConfigFromEnv({ ...BASE, SCENA_STORE_ROW: ' stage ' })?.rowId).toBe('stage')
  })

  it('refuză orice altceva, cu o eroare și nu cu o cădere pe alt rând', () => {
    for (const bad of ['Stage', 'a b', 'a/b', 'a:b', 'a;b', '-x', '_x', 'x'.repeat(33), 'ștage', "main' or 1=1", 'a%20b', '../x', 'backup:main:x']) {
      expect(() => parseStoreRow(bad), bad).toThrow(StoreUnavailableError)
      expect(() => remoteConfigFromEnv({ ...BASE, SCENA_STORE_ROW: bad }), bad).toThrow(StoreUnavailableError)
    }
  })

  it('două instalări pe același tabel își țin datele separat, iar fiecare își spune rândul', async () => {
    const api = fakeSupabase()
    const make = (row: string | undefined) => new RemoteStore({ ...remoteConfigFromEnv({ ...BASE, ...(row ? { SCENA_STORE_ROW: row } : {}) })!, fetch: api.fetch }, seed, () => NOW)
    const stage = make('stage')
    const jury = make('jury')
    const legacy = make(undefined)
    expect([stage.rowName, jury.rowName, legacy.rowName]).toEqual(['stage', 'jury', 'main'])
    await stage.run((s) => s.coupons.set('DOAR-SCENA', 'fan:1'))
    await jury.run((s) => s.coupons.set('DOAR-JURIU', 'fan:2'))
    await legacy.run(() => undefined)
    expect([...api.rows.keys()].sort()).toEqual(['jury', 'main', 'stage'])
    // a new instance of each sees only its own row
    expect(await make('stage').run((s) => [s.coupons.has('DOAR-SCENA'), s.coupons.has('DOAR-JURIU')])).toEqual([true, false])
    expect(await make('jury').run((s) => [s.coupons.has('DOAR-SCENA'), s.coupons.has('DOAR-JURIU')])).toEqual([false, true])
    expect(await make(undefined).run((s) => [s.coupons.has('DOAR-SCENA'), s.coupons.has('DOAR-JURIU')])).toEqual([false, false])
  })
})
