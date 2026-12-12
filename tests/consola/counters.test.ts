import { describe, expect, it } from 'vitest'
import { countersToday } from '../../src/domain/consola/counters'
import { acceptOffer } from '../../src/domain/recomandari/decide'
import { offersFor } from '../../src/domain/recomandari/offers'
import { createMemoryStore } from '../../src/domain/store'
import { buyWith, fanId, fullStore, ask, IOANA, NOW } from '../integration/helpers'
import { readClipsNow } from './read-clips'

const DAY_AFTER = new Date('2026-11-27T12:00:00Z')

describe('numărătorile de azi, din jurnal', () => {
  it('un magazin gol are patru zerouri', () => {
    expect(countersToday(createMemoryStore(), NOW)).toEqual({ tickets_sold: 0, questions: 0, offers_accepted: 0, clips_read: 0 })
  })

  it('numără biletele vândute, întrebările, ofertele acceptate și clipurile citite, doar din ziua cerută', async () => {
    const store = fullStore()
    const seeded = countersToday(store, NOW)
    // the seed already read every clip once today, and nothing else happens on that day
    expect(seeded.clips_read).toBe(store.clips.size)
    expect(seeded.questions).toBe(0)

    buyWith(store, 'nou.cumparator@example.test', null, DAY_AFTER)
    buyWith(store, 'alt.cumparator@example.test', null, DAY_AFTER)
    await ask(store, IOANA, 'Pot face upgrade la bilet?', DAY_AFTER)
    const offer = offersFor(store, fanId(store, IOANA), DAY_AFTER).find((o) => o.sku === null && o.benefit_id !== null)
    if (!offer) throw new Error('no benefit offer')
    expect(acceptOffer(store, offer.id, DAY_AFTER).ok).toBe(true)
    readClipsNow(store, DAY_AFTER, 3)

    expect(countersToday(store, DAY_AFTER)).toEqual({ tickets_sold: 2, questions: 1, offers_accepted: 1, clips_read: 3 })
    // the first day is unchanged, and the counters never look past `now`
    expect(countersToday(store, NOW)).toEqual(seeded)
    expect(countersToday(store, new Date('2026-11-27T00:00:00Z'))).toEqual({ tickets_sold: 0, questions: 0, offers_accepted: 0, clips_read: 0 })
  })
})
