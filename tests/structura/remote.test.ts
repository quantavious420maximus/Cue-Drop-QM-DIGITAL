import { describe, expect, it } from 'vitest'
import { createSeededStore, seedEverything } from '../../src/domain/demo-data'
import { RemoteStore } from '../../src/domain/remote-store'
import { takeSnapshot } from '../../src/domain/snapshot'
import { buildStore, type Store } from '../../src/domain/store'
import { seedStructura, SEED_VERSION_KEY } from '../../src/domain/structura/seed'
import { fakeSupabase } from '../domain/fake-supabase'
import { NOW } from '../integration/helpers'

const seed = (store: Store, now: Date) => {
  createSeededStore(store, now)
  seedEverything(store, now)
}

/** A row the way the last deployment saved it: the starting data, the old collections, no seed version. */
function oldRow() {
  const built = buildStore(() => {})
  seed(built.store, NOW)
  const snapshot = takeSnapshot(built)
  snapshot.collections.places = [['scena-a', { id: 'scena-a', kind: 'scena', name: 'Beach, Please! Stage', x: 1, y: 2, manager_assignment_id: null }]]
  snapshot.collections.departments = [['dep:tehnic', { id: 'dep:tehnic', division_id: 'div:x', name: 'Tehnic', head_title: 'Șef', purpose: 'x', enabled: true }]]
  for (const name of ['directions', 'subdepartments', 'posts', 'workPoints', 'procedures']) snapshot.collections[name] = []
  snapshot.collections.counters = snapshot.collections.counters.filter(([k]) => k !== SEED_VERSION_KEY)
  return snapshot
}

describe('o stocare la distanță salvată de o versiune veche', () => {
  it('primește structura nouă la citire, o salvează, iar a doua citire nu mai scrie nimic', async () => {
    const api = fakeSupabase()
    api.row = { id: 'main', version: 7, data: oldRow() }
    const remote = new RemoteStore({ url: 'https://proiect.supabase.co', key: 'cheie-de-proba', fetch: api.fetch }, seed, () => NOW, seedStructura)
    const counts = await remote.run((store) => ({ posts: store.posts.size, departments: store.departments.size, old: store.departments.has('dep:tehnic') }))
    expect(counts).toEqual({ posts: 959, departments: 84, old: false })
    expect(api.row?.version).toBe(8)
    const saved = api.row?.data as ReturnType<typeof oldRow>
    expect(saved.collections.posts).toHaveLength(959)
    expect(saved.collections.places).toBeUndefined()

    const patches = () => api.calls.filter((c) => c.method === 'PATCH').length
    const before = patches()
    const second = new RemoteStore({ url: 'https://proiect.supabase.co', key: 'cheie-de-proba', fetch: api.fetch }, seed, () => NOW, seedStructura)
    expect(await second.run((store) => store.posts.size)).toBe(959)
    expect(patches()).toBe(before)
    expect(api.row?.version).toBe(8)
  })

  it('instantaneul stocării cu structura nu e uriaș', () => {
    const built = buildStore(() => {})
    seed(built.store, NOW)
    const kb = JSON.stringify(takeSnapshot(built)).length / 1024
    console.log(`instantaneu cu structura: ${kb.toFixed(0)} KB`)
    expect(kb).toBeLessThan(700)
  })
})
