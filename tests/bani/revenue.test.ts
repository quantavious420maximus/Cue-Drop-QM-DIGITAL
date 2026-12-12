import { describe, expect, it } from 'vitest'
import { setRevenueFeed, type RevenueFeed } from '../../src/domain/bani/feed'
import { revenueView, simulatedSales } from '../../src/domain/bani/revenue'
import { writeIngest, writeEmitter } from '../../src/domain/ingest/config'
import { dayKeyOf } from '../../src/domain/ingest/events'
import type { MinuteRow } from '../../src/domain/ingest/sink'
import { at, controlStore } from '../control/helpers'

const NOW = at(22, 14)
const MIN = 60_000

describe('venituri în simulare', () => {
  const store = controlStore()
  const v = revenueView(store, NOW)

  it('spune că e simulat și are cifre', () => {
    expect(v.source).toBe('simulator')
    expect(v.label).toBe('simulat')
    expect(v.note).toMatch(/simulate/)
    expect(v.totals.spend).toBeGreaterThan(0)
    expect(v.totals.payments).toBeGreaterThan(0)
    expect(v.totals.basket).toBe(Math.round(v.totals.spend / v.totals.payments))
  })

  it('orele, locurile și zilele dau aceeași sumă', () => {
    const byHours = v.hours.reduce((n, h) => n + h.bars + h.stands, 0)
    const byPlaces = v.places.reduce((n, p) => n + p.bani, 0)
    expect(Math.abs(byHours - v.totals.spend)).toBeLessThanOrEqual(v.hours.length * 20)
    expect(Math.abs(byPlaces - v.totals.spend)).toBeLessThanOrEqual(v.places.length * 2)
    expect(v.days).toHaveLength(5)
    const today = v.days.find((d) => d.state === 'in_curs')!
    expect(today.bars + today.stands).toBe(v.totals.spend)
    expect(v.totals.topup).toBeGreaterThan(v.totals.spend)
  })

  it('are produse, bilete din comenzile de test și comparația cu ziua precedentă', () => {
    expect(v.products.length).toBeGreaterThan(0)
    expect(v.products[0].units).toBeGreaterThanOrEqual(v.products[v.products.length - 1].units)
    expect(v.tickets.orders).toBe(store.orders.size)
    expect(v.tickets.total).toBe([...store.orders.values()].reduce((n, o) => n + o.totals.grand_total, 0))
    expect(v.compare?.previous_label).toMatch(/simulată/)
    expect(v.compare?.previous_full).toBeGreaterThan(0)
  })

  it('e deterministă și nu scrie în magazie', () => {
    expect(revenueView(store, NOW)).toEqual(v)
    expect(simulatedSales(store, NOW).places.size).toBeGreaterThan(0)
  })
})

describe('venituri din plăți (Live)', () => {
  const live = () => {
    const store = controlStore()
    writeIngest(store, { source: 'live' })
    writeEmitter(store, { epoch: 0 })
    return store
  }
  const feedOf = (store: ReturnType<typeof live>, rows: { minute: number; ref: string; count: number; amount: number }[], extra: Partial<RevenueFeed> = {}): void => {
    const minutes: MinuteRow[] = rows.map((r) => ({ ...r, series: 'payment', epoch: 0 }))
    setRevenueFeed(store, { at: NOW.getTime(), today: dayKeyOf(NOW.getTime()), previous: dayKeyOf(NOW.getTime() - 24 * 60 * MIN), minutes, days: [], failed: false, ...extra })
  }

  it('fără plăți: spune că nu are date și nu inventează nimic', () => {
    const store = live()
    feedOf(store, [])
    const v = revenueView(store, NOW)
    expect(v.source).toBe('live')
    expect(v.label).toBe('live')
    expect(v.no_data).toBe(true)
    expect(v.totals.spend).toBe(0)
    expect(v.totals.topup).toBeNull()
    expect(v.compare?.previous_full).toBeNull()
  })

  it('cu plăți: sume exacte pe oră și pe loc, încărcările lipsesc, coșul mediu e suma pe plăți', () => {
    const store = live()
    const t = NOW.getTime()
    feedOf(store, [
      { minute: t - 10 * MIN, ref: 'bar-2', count: 4, amount: 4 * 2000 },
      { minute: t - 70 * MIN, ref: 'bar-2', count: 2, amount: 2 * 3000 },
      { minute: t - 5 * MIN, ref: 'stand-1', count: 5, amount: 5 * 1000 },
      { minute: t - 25 * 60 * MIN, ref: 'bar-3', count: 10, amount: 10 * 2500 },
    ])
    const v = revenueView(store, NOW)
    expect(v.no_data).toBe(false)
    expect(v.totals.bars).toBe(14000)
    expect(v.totals.stands).toBe(5000)
    expect(v.totals.payments).toBe(11)
    expect(v.totals.basket).toBe(Math.round(19000 / 11))
    expect(v.totals.topup).toBeNull()
    expect(v.hours.every((h) => h.topup === null)).toBe(true)
    expect(v.places[0]).toMatchObject({ id: 'bar-2', bani: 14000 })
    expect(v.compare?.previous_full).toBe(25000)
    expect(v.note).toMatch(/Încărcările nu vin ca evenimente/)
  })

  it('un feed căzut e spus, nu ascuns', () => {
    const store = live()
    feedOf(store, [], { failed: true })
    expect(revenueView(store, NOW).note).toMatch(/nu au putut fi citite/)
  })
})
