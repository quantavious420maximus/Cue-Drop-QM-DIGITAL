import { describe, expect, it } from 'vitest'
import { getLaunch, startLaunch, stopLaunch } from '../../src/domain/antifrauda/launch'
import { list } from '../../src/domain/journal'
import { createMemoryStore } from '../../src/domain/store'
import { NOW } from './helpers'

describe('lansarea', () => {
  it('pornește oprită, cu un ritm implicit', () => {
    expect(getLaunch(createMemoryStore())).toEqual({ active: false, admit_per_tick: 10, started_at: null })
  })

  it('startLaunch pornește, scrie în jurnal și golește coada veche', () => {
    const store = createMemoryStore()
    store.queue.set('vechi', { session_id: 'vechi', lane: 'normal', seq: 1, joined_at: '', admitted_at: null, expires_at: null, synthetic: true })
    const r = startLaunch(store, { admit_per_tick: 5 }, 'organizator', NOW)
    expect(r).toEqual({ ok: true, value: { active: true, admit_per_tick: 5, started_at: NOW.toISOString() } })
    expect(store.queue.size).toBe(0)
    expect(list(store, { type: 'launch.started' })).toHaveLength(1)
  })

  it('pornită deja: schimbă doar ritmul, fără alt eveniment', () => {
    const store = createMemoryStore()
    startLaunch(store, { admit_per_tick: 5 }, 'o', NOW)
    startLaunch(store, { admit_per_tick: 20 }, 'o', new Date(NOW.getTime() + 1000))
    expect(getLaunch(store)).toMatchObject({ active: true, admit_per_tick: 20, started_at: NOW.toISOString() })
    expect(list(store, { type: 'launch.started' })).toHaveLength(1)
  })

  it('refuză un ritm greșit', () => {
    const store = createMemoryStore()
    for (const bad of [0, -1, 1.5, 5000]) {
      const r = startLaunch(store, { admit_per_tick: bad }, 'o', NOW)
      expect(r.ok).toBe(false)
    }
    expect(getLaunch(store).active).toBe(false)
  })

  it('stopLaunch oprește, o singură dată în jurnal', () => {
    const store = createMemoryStore()
    startLaunch(store, {}, 'o', NOW)
    expect(stopLaunch(store, 'o', NOW)).toMatchObject({ ok: true, value: { active: false } })
    stopLaunch(store, 'o', NOW)
    expect(list(store, { type: 'launch.stopped' })).toHaveLength(1)
  })
})
