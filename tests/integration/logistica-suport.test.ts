import { describe, expect, it } from 'vitest'
import { DAY_PRODUCT_SKU, MOVABLE_SLOT } from '../../src/domain/logistica/seed'
import { applyMove } from '../../src/domain/logistica/move'
import { notificationsFor, sentNotices } from '../../src/domain/logistica/notify'
import { fullStore, NOW, signalsLike } from './helpers'

describe('legătura 3: un concert mutat în Logistică anunță fanii și se vede în Suport', () => {
  it('deținătorii biletului de zi primesc anunțul, Suport arată câți fani au fost anunțați, iar semnalul apare', () => {
    const store = fullStore()
    const holders = [...store.tickets.values()].filter((t) => t.mapping_name === DAY_PRODUCT_SKU)
    expect(holders).toHaveLength(5)
    const other = [...store.tickets.values()].find((t) => t.mapping_name !== DAY_PRODUCT_SKU)
    if (!other) throw new Error('no other ticket')
    expect(signalsLike(store, 'Program mutat')).toEqual([])
    expect(sentNotices(store)).toEqual([])

    const moved = applyMove(store, MOVABLE_SLOT, '2027-07-08T22:30', 'planificator:test', NOW)
    expect(moved.ok).toBe(true)

    // every holder of a day ticket for that day has the notice, nobody else
    for (const t of holders) expect(notificationsFor(store, t.barcode)).toHaveLength(1)
    expect(notificationsFor(store, other.barcode)).toEqual([])
    expect(notificationsFor(store, holders[0].barcode)[0].text).toContain('Trupa Nisipul Cântă')

    // the Suport console reads these notices
    expect(sentNotices(store)).toMatchObject([{ slot_id: MOVABLE_SLOT, act: 'Trupa Nisipul Cântă', from: '2027-07-08T21:30', to: '2027-07-08T22:30', fans: 5, tickets: 5 }])

    const [signal] = signalsLike(store, 'Program mutat')
    expect(signal).toMatchObject({ source: 'logistica', severity: 1, href: '/consola/suport' })
    expect(signal.detail).toContain('5 fani anunțați')

    // a day later it is no longer today's news
    expect(signalsLike(store, 'Program mutat', new Date(NOW.getTime() + 25 * 3_600_000))).toEqual([])
  })
})
