import { describe, expect, it } from 'vitest'
import { buildStore, COLLECTION_NAMES, createMemoryStore } from '../../src/domain/store'
import { restoreSnapshot, takeSnapshot } from '../../src/domain/snapshot'
import { createSeededStore, seedEverything } from '../../src/domain/demo-data'
import { KIND_LABEL, WORK_POINT_KINDS } from '../../src/domain/structura/types'

describe('colecțiile structurii', () => {
  it('sunt în stoc, în lista de nume și gata goale', () => {
    const store = createMemoryStore()
    for (const n of ['directions', 'departments', 'subdepartments', 'posts', 'workPoints', 'procedures', 'decisions'] as const) {
      expect(COLLECTION_NAMES).toContain(n)
      expect(store[n].size).toBe(0)
    }
  })

  it('trec prin instantaneu și înapoi', () => {
    const built = buildStore(() => {})
    built.store.workPoints.set('w', { id: 'w', kind: 'scena', name: 'Scenă 1', display_name: 'Scenă 1', x: 10, z: 20 })
    const copy = buildStore(() => {})
    restoreSnapshot(copy, takeSnapshot(built))
    expect(copy.store.workPoints.get('w')?.display_name).toBe('Scenă 1')
  })

  it('fiecare fel de punct de lucru are un nume', () => {
    for (const k of WORK_POINT_KINDS) expect(KIND_LABEL[k]).toBeTruthy()
  })

  it('cele 959 de posturi trec întregi prin instantaneu, scris ca JSON, și instantaneul rămâne mic', () => {
    const now = new Date('2026-11-26T12:00:00Z')
    const built = buildStore(() => {})
    createSeededStore(built.store, now)
    seedEverything(built.store, now)
    const text = JSON.stringify(takeSnapshot(built))
    const copy = buildStore(() => {})
    restoreSnapshot(copy, JSON.parse(text))
    expect([...copy.store.posts.entries()]).toEqual([...built.store.posts.entries()])
    expect(copy.store.posts.size).toBe(959)
    // the posts are written without their field names and with every long text once
    const posts = JSON.stringify(takeSnapshot(built).collections.posts)
    expect(posts.length / 1024).toBeLessThan(260)
    expect(text.length / 1024).toBeLessThan(700)
  })
})
