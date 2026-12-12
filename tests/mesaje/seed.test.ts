import { describe, expect, it } from 'vitest'
import { MESAJE_SEED_KEY, seedMesaje } from '../../src/domain/mesaje/seed'
import { isOpenStatus, MESSAGE_MAX } from '../../src/domain/mesaje/types'
import { freshStore } from './helpers'

describe('datele de pornire ale mesageriei', () => {
  const store = freshStore()

  it('sunt mici: cam 60 de mesaje și cel mult 15 predări', () => {
    expect(store.messages.size).toBeGreaterThanOrEqual(45)
    expect(store.messages.size).toBeLessThanOrEqual(70)
    expect(store.handoffs.size).toBe(15)
    expect(store.threads.size).toBeLessThanOrEqual(40)
    expect(store.counters.get(MESAJE_SEED_KEY)).toBe(1)
  })

  it('spun o poveste coerentă: fiecare mesaj e într-un fir real, scris de un post real, în ordine, sub limită', () => {
    const counts = new Map<string, number>()
    for (const m of store.messages.values()) {
      const t = store.threads.get(m.thread_id)
      expect(t, m.id).toBeDefined()
      expect(store.posts.has(m.from_post_id), m.id).toBe(true)
      expect(m.text.length).toBeLessThanOrEqual(MESSAGE_MAX)
      expect(m.text).not.toMatch(/—/)
      counts.set(m.thread_id, Math.max(counts.get(m.thread_id) ?? 0, m.n))
      for (const id of m.mentions) expect(store.posts.has(id)).toBe(true)
    }
    for (const t of store.threads.values()) {
      expect(counts.get(t.id), t.id).toBe(t.message_count)
      expect(t.post_ids.every((p) => store.posts.has(p))).toBe(true)
      expect(t.department_ids.every((d) => store.departments.has(d))).toBe(true)
    }
  })

  it('predările au termen, stare și fir; cele refuzate au motiv; stările se văd în istoric', () => {
    const states = new Set<string>()
    for (const h of store.handoffs.values()) {
      states.add(h.status)
      expect(store.threads.get(h.thread_id)?.handoff_id).toBe(h.id)
      expect(Number.isNaN(Date.parse(h.due))).toBe(false)
      expect(h.history[0].status).toBe('trimisa')
      expect(h.history[h.history.length - 1].status).toBe(h.status)
      if (h.status === 'refuzata') expect(h.refuse_reason).toBeTruthy()
      if (h.kind === 'atribuire') expect(h.to_post_id).not.toBeNull()
    }
    expect(states).toEqual(new Set(['trimisa', 'primita', 'in_lucru', 'inchisa', 'refuzata']))
    expect([...store.handoffs.values()].filter((h) => isOpenStatus(h.status)).length).toBeGreaterThanOrEqual(8)
  })

  it('povestea ține de problemele existente: Crowd management cu Securitate, Baruri cu Logistică, Financiar cu un departament', () => {
    const about = (dep: string) => [...store.threads.values()].filter((t) => t.department_ids.includes(`dep-${dep}`))
    expect(about('47').some((t) => t.department_ids.includes('dep-46'))).toBe(true)
    expect(about('60').some((t) => t.department_ids.includes('dep-42'))).toBe(true)
    expect([...store.threads.values()].some((t) => t.object?.kind === 'factura' && t.department_ids.includes('dep-14'))).toBe(true)
  })

  it('versionat: o a doua rulare nu scrie nimic, o stocare fără seminție o primește', () => {
    const before = [...store.messages.values()].map((m) => m.id).join()
    seedMesaje(store)
    expect([...store.messages.values()].map((m) => m.id).join()).toBe(before)
    const old = freshStore()
    old.counters.delete(MESAJE_SEED_KEY)
    for (const m of [...old.messages.values()]) old.messages.delete(m.id)
    seedMesaje(old)
    expect(old.messages.size).toBe(store.messages.size)
  })
})
