import { describe, expect, it } from 'vitest'
import { startLaunch } from '../../src/domain/antifrauda/launch'
import { admitNext, joinQueue, moveToSlowQueue, queueStatus } from '../../src/domain/antifrauda/queue'
import { list } from '../../src/domain/journal'
import { createMemoryStore } from '../../src/domain/store'
import { NOW } from './helpers'

function launched(rate = 2) {
  const store = createMemoryStore()
  startLaunch(store, { admit_per_tick: rate }, 'o', NOW)
  return store
}

describe('coada', () => {
  it('locurile urmează ordinea sosirii', () => {
    const store = launched()
    expect(joinQueue(store, 'a', NOW)).toMatchObject({ position: 1, ahead: 0, admitted: false, token: null })
    expect(joinQueue(store, 'b', NOW)).toMatchObject({ position: 2, ahead: 1 })
    expect(joinQueue(store, 'c', NOW)).toMatchObject({ position: 3, ahead: 2 })
  })

  it('joinQueue e idempotent: aceeași sesiune păstrează locul și nu se scrie de două ori', () => {
    const store = launched()
    joinQueue(store, 'a', NOW)
    joinQueue(store, 'b', NOW)
    const again = joinQueue(store, 'a', new Date(NOW.getTime() + 5000))
    expect(again).toMatchObject({ position: 1, ahead: 0 })
    expect(store.queue.size).toBe(2)
    expect(list(store, { type: 'queue.joined' })).toHaveLength(2)
  })

  it('o sesiune necunoscută nu e în coadă', () => {
    expect(queueStatus(launched(), 'nimeni', NOW)).toEqual({ position: 0, ahead: 0, admitted: false, token: null, state: 'absent', lane: null })
  })

  it('admitNext lasă să între admit_per_tick oameni, în ordine, și le dă token', () => {
    const store = launched(2)
    for (const s of ['a', 'b', 'c']) joinQueue(store, s, NOW)
    expect(admitNext(store, NOW)).toBe(2)
    expect(queueStatus(store, 'a', NOW)).toMatchObject({ admitted: true, state: 'admitted', position: 0 })
    expect(queueStatus(store, 'a', NOW).token).toMatch(/^\d+\.[0-9a-f]{64}$/)
    expect(queueStatus(store, 'b', NOW).admitted).toBe(true)
    expect(queueStatus(store, 'c', NOW)).toMatchObject({ admitted: false, position: 1, ahead: 0 })
    expect(list(store, { type: 'queue.admitted' })).toHaveLength(2)
  })

  it('nu admite nimic când nu e lansare activă', () => {
    const store = createMemoryStore()
    joinQueue(store, 'a', NOW)
    expect(admitNext(store, NOW)).toBe(0)
    expect(queueStatus(store, 'a', NOW).admitted).toBe(false)
  })

  it('coada lentă primește câte unul la al treilea tick', () => {
    const store = launched(1)
    joinQueue(store, 'n1', NOW)
    joinQueue(store, 'n2', NOW)
    joinQueue(store, 'n3', NOW)
    joinQueue(store, 'n4', NOW)
    moveToSlowQueue(store, 'lent1', NOW)
    moveToSlowQueue(store, 'lent2', NOW)
    expect(admitNext(store, NOW)).toBe(1) // tick 1
    expect(admitNext(store, NOW)).toBe(1) // tick 2
    expect(queueStatus(store, 'lent1', NOW).admitted).toBe(false)
    expect(admitNext(store, NOW)).toBe(2) // tick 3: unul normal și unul lent
    expect(queueStatus(store, 'lent1', NOW)).toMatchObject({ admitted: true, lane: 'slow' })
    expect(queueStatus(store, 'lent2', NOW)).toMatchObject({ admitted: false, position: 1 })
    admitNext(store, NOW)
    admitNext(store, NOW)
    expect(queueStatus(store, 'lent2', NOW).admitted).toBe(false) // tick 4 și 5
    admitNext(store, NOW) // tick 6
    expect(queueStatus(store, 'lent2', NOW).admitted).toBe(true)
  })

  it('o admitere expirată iese din coadă și joinQueue o pune la coadă din nou', () => {
    const store = launched(5)
    joinQueue(store, 'a', NOW)
    admitNext(store, NOW)
    const later = new Date(NOW.getTime() + 11 * 60 * 1000)
    expect(queueStatus(store, 'a', later)).toMatchObject({ admitted: false, state: 'expired', token: null })
    expect(joinQueue(store, 'a', later)).toMatchObject({ state: 'waiting', position: 1 })
  })
})
