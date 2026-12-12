import { expect, it } from 'vitest'
import { MemoryBackups } from '../../src/domain/ops/backup'
import { append } from '../../src/domain/journal'
import { isSnapshot, restoreInto, snapshotOf } from '../../src/domain/snapshot'
import { createMemoryStore } from '../../src/domain/store'

it('un instantaneu păstrează jurnalul de la momentul salvării, inclusiv după restaurări repetate', () => {
  const store = createMemoryStore()
  const record = (n: number) => append(store, { type: 'demo', actor: null, subject: 's', data: { n }, synthetic: true }, new Date())
  record(1)
  const copy = snapshotOf(store)
  record(2)
  expect(copy.journal).toHaveLength(1)
  for (let i = 0; i < 2; i++) {
    restoreInto(store, copy)
    expect(store.journal.all()).toEqual(copy.journal)
    store.journal.clear()
    expect(copy.journal).toHaveLength(1)
  }
})

it('respinge colecțiile deteriorate înainte să fie încărcate parțial', () => {
  const base = { version: 1, journal: [] }
  expect(isSnapshot({ ...base, collections: {} })).toBe(true)
  for (const collections of [[], { coupons: [null] }, { counters: [[4, 2]] }, { posts: [['p', [2]]] }]) {
    expect(isSnapshot({ ...base, collections })).toBe(false)
  }
})

it('citirea unei copii din memorie nu permite modificarea originalului', async () => {
  const backups = new MemoryBackups()
  const store = createMemoryStore()
  store.coupons.set('TEST', 'demo')
  const meta = await backups.save(snapshotOf(store), 'owner', new Date())
  const id = meta.id
  meta.id = 'changed'
  const first = await backups.latest()
  first!.snapshot.collections.coupons.length = 0
  const [listed] = await backups.list()
  listed.id = 'changed'
  const next = await backups.latest()
  expect(next?.meta.id).toBe(id)
  expect(next?.snapshot.collections.coupons).toEqual([['TEST', 'demo']])
})
