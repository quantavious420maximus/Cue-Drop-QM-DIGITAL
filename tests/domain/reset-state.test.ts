import { describe, expect, it } from 'vitest'
import { freshStore, previewReset, resetDemo, resetDemoData, stateOf, GROUPS } from '../../src/domain/reset'
import { COLLECTION_NAMES } from '../../src/domain/store'
import { buyWith, ask, fullStore, IOANA, NOW, ruleOf, CAMPANIE } from '../integration/helpers'
import { changeRule } from '../../src/domain/juridic/change'
import { startLaunch } from '../../src/domain/antifrauda/launch'
import { createEvent } from '../../src/domain/evenimente/events'
import { OWNER } from '../../src/domain/acces/access'

describe('reset: ce spune și ce face', () => {
  it('doi stocuri proaspete, făcute la același moment, au aceeași stare: idurile trase la întâmplare nu contează, valorile și legăturile da', () => {
    expect(stateOf(freshStore(NOW))).toEqual(stateOf(freshStore(NOW)))
  })

  it('o schimbare adevărată se vede în stare, nu e ascunsă de mascarea idurilor', () => {
    const a = freshStore(NOW)
    const b = freshStore(NOW)
    const rule = [...b.rules.values()][0]
    b.rules.set(rule.id, { ...rule, value: `${rule.value}-schimbat` })
    expect(stateOf(a)).not.toEqual(stateOf(b))
    b.rules.set(rule.id, rule)
    expect(stateOf(a)).toEqual(stateOf(b))
    b.coupons.set('ZZZZZ99', 'fan:demo')
    expect(stateOf(a).collections.coupons.length).not.toBe(stateOf(b).collections.coupons.length)
  })

  it('un stoc proaspăt, văzut la un alt moment, nu pare schimbat: lista e goală', () => {
    const store = freshStore(NOW)
    const later = new Date(NOW.getTime() + 3 * 86_400_000)
    const p = previewReset(store, later)
    expect(p.clean, JSON.stringify(p.rows)).toBe(true)
    expect(p.rows).toEqual([])
  })

  it('grupele acoperă toate colecțiile, o singură dată', () => {
    const all = Object.values(GROUPS).flat() as string[]
    expect(new Set(all).size).toBe(all.length)
    expect([...COLLECTION_NAMES].filter((n) => !all.includes(n))).toEqual([])
    expect(all.filter((n) => !(COLLECTION_NAMES as readonly string[]).includes(n))).toEqual([])
  })

  it('după o sesiune încărcată, lista numără ce se șterge, ce revine și ce se readuce, inclusiv evenimentele pregătite și colecțiile Bucla', async () => {
    const store = fullStore()
    buyWith(store, 'cineva@example.test', 'ANDRU27', NOW)
    await ask(store, IOANA, 'Cât costă taxa de check-in?')
    changeRule(store, ruleOf(store, 'age', CAMPANIE).id, '21', 'jurist:test', NOW)
    startLaunch(store, {}, 'test', NOW)
    const ev = createEvent(store, OWNER, { name: 'Un eveniment pregătit', starts_on: '2027-07-01', ends_on: '2027-07-03', venue: 'Plaja' }, NOW)
    expect(ev.ok).toBe(true)
    store.buclaOpens.set('o-9', { id: 'o-9', clip_id: 'x', code: 'abcdefghjk', fan_id: null, session: 'a1b2c3d4-e5f6-4789-a012-3456789abcde', at: NOW.toISOString() })
    store.buclaLinks.set('abcdefghjk', { code: 'abcdefghjk', clip_id: 'x', fan_id: null, created_at: NOW.toISOString() })
    const p = previewReset(store, NOW)
    expect(p.clean).toBe(false)
    const row = (g: string) => p.rows.find((r) => r.group === g)
    expect(row('events')?.erased).toBe(1)
    expect(row('bucla')).toMatchObject({ erased: 2 })
    expect(row('orders')?.erased).toBeGreaterThan(0)
    expect(row('support')?.erased).toBeGreaterThanOrEqual(1) // the changed rule (and the question that opened a case): the changed version goes
    expect(row('support')?.restored).toBeGreaterThanOrEqual(1) // the original rule comes back
    expect(p.rows.find((r) => r.group === 'other')).toBeUndefined()
    expect(p.journal.now).toBeGreaterThan(p.journal.start)
  })

  it('după resetDemoData, magazia e identică cu un stoc proaspăt, colecție cu colecție și jurnal cu jurnal', async () => {
    const store = fullStore()
    buyWith(store, 'cineva@example.test', 'ANDRU27', NOW)
    await ask(store, IOANA, 'Care este soldul brățării mele?')
    createEvent(store, OWNER, { name: 'Pregătit', starts_on: '2027-07-01', ends_on: '2027-07-02', venue: 'Plaja' }, NOW)
    store.buclaLinks.set('abcdefghjk', { code: 'abcdefghjk', clip_id: 'x', fan_id: null, created_at: NOW.toISOString() })
    resetDemoData(store, NOW)
    const fresh = freshStore(NOW)
    expect(stateOf(store)).toEqual(stateOf(fresh))
    expect(store.evenimente.size).toBe(0)
    expect(store.buclaLinks.size).toBe(0)
    expect(store.buclaOpens.size).toBe(0)
    expect(store.buclaPerks.size).toBe(0)
  })

  it('resetDemo cere lista pe care a văzut-o omul, refuză o listă veche și, după reset, magazia e cea proaspătă plus o singură linie de jurnal care spune cine a făcut-o', async () => {
    const store = fullStore()
    buyWith(store, 'altcineva@example.test', 'ANDRU27', NOW)
    expect(resetDemo(store, 'organizator', null, NOW)).toMatchObject({ ok: false, code: 'NOT_CONFIRMED' })
    const seen = previewReset(store, NOW)
    // something changes after the person read the list
    buyWith(store, 'inca-unul@example.test', 'ANDRU27', NOW)
    expect(resetDemo(store, 'organizator', seen.digest, NOW)).toMatchObject({ ok: false, code: 'STALE' })
    expect(store.orders.size).toBeGreaterThan(3)
    const again = previewReset(store, NOW)
    const done = resetDemo(store, 'Andru, organizator', again.digest, NOW)
    expect(done.ok).toBe(true)
    const fresh = stateOf(freshStore(NOW))
    const now = stateOf(store)
    for (const name of COLLECTION_NAMES) {
      expect(now.collections[name], name).toEqual(fresh.collections[name])
    }
    expect(now.journal).toHaveLength(fresh.journal.length + 1)
    const last = store.journal.all().at(-1)!
    expect(last).toMatchObject({ type: 'demo.reset', actor: 'Andru, organizator' })
    expect(now.journal.slice(0, fresh.journal.length)).toEqual(fresh.journal)
    // asked again right away, there is nothing to undo: the line the reset wrote does not count
    const after = previewReset(store, NOW)
    expect(after.rows).toEqual([])
    expect(after.clean).toBe(true)
  })
})
