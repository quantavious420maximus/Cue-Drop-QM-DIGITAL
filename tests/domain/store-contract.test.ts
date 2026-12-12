import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { createFileStore } from '../../src/domain/file-store'
import { RemoteStore, StoreUnavailableError } from '../../src/domain/remote-store'
import { isolatedView, snapshotOf } from '../../src/domain/snapshot'
import { COLLECTION_NAMES, createMemoryStore } from '../../src/domain/store'
import { fakeSupabase } from './fake-supabase'

const damaged = { version: 1, collections: { coupons: [['partial', 'demo']], counters: [null] }, journal: [] }
const instance = (api: ReturnType<typeof fakeSupabase>) => new RemoteStore(
  { url: 'https://store.invalid', key: randomUUID(), fetch: api.fetch },
  s => { s.counters.set('count', 0) },
)

it('toate cele 78 de colecții sunt incluse în instantaneul inițial', () => {
  const keys = Object.keys(snapshotOf(createMemoryStore()).collections)
  expect(keys).toEqual([...COLLECTION_NAMES])
  expect(keys).toHaveLength(78)
})

it('un fișier deteriorat nu încarcă fragmente, iar copiile izolate nu scriu pe disc', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cue-drop-contract-'))
  try {
    const file = join(dir, 'store.json')
    writeFileSync(file, JSON.stringify(damaged))
    const store = createFileStore(file)
    expect(store.coupons.size).toBe(0)
    store.coupons.set('real', 'owner')
    await Promise.resolve()
    const view = isolatedView(store)
    view.coupons.set('temp', 'role')
    await Promise.resolve()
    expect([...createFileStore(file).coupons.entries()]).toEqual([['real', 'owner']])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

it('refuză un rând deteriorat fără să-l înlocuiască pe server', async () => {
  const api = fakeSupabase()
  api.row = { id: 'main', version: 5, data: damaged }
  await expect(instance(api).run(store => store.counters.size)).rejects.toBeInstanceOf(StoreUnavailableError)
  expect(api.calls.every(call => call.method === 'GET')).toBe(true)
  expect(api.row.version).toBe(5)
})

it('două instanțe pot actualiza același contor fără să piardă actualizări', async () => {
  const api = fakeSupabase()
  const a = instance(api)
  const b = instance(api)
  await a.run(s => s.counters.get('count'))
  await Promise.all([a, b].map(server => server.run(s => {
    s.counters.set('count', (s.counters.get('count') ?? 0) + 1)
  })))
  expect(await instance(api).run(s => s.counters.get('count'))).toBe(2)
  expect(api.row?.version).toBe(3)
})
