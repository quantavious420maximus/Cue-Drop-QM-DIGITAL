import { describe, expect, it } from 'vitest'
import { planGaps } from '../../src/domain/recomandari/gaps'
import type { Offer } from '../../src/domain/recomandari/types'
import { buy, CAMPING, fan, IOANA, MATEI, NOW, setup } from './helpers'

const accepted = (fanId: string, gap: Offer['gap']): Offer => ({
  id: `o:${gap}`, fan_id: fanId, gap, benefit_id: null, sku: null, title: 'x', quantity: 1, unit_price: null, reason: '', status: 'accepted', created_at: NOW.toISOString(), decided_at: NOW.toISOString(),
})

describe('planGaps', () => {
  it('un fan cu bilet și nimic altceva are toate cele patru goluri', () => {
    const s = setup()
    expect(planGaps(s, fan(s, IOANA).id)).toEqual(['transport', 'cazare', 'fast_lane', 'upgrade'])
  })

  it('cazarea cumpărată într-o comandă închide golul cazare', () => {
    const s = setup()
    buy(s, IOANA, [{ sku: CAMPING, quantity: 1 }])
    expect(planGaps(s, fan(s, IOANA).id)).toEqual(['transport', 'fast_lane', 'upgrade'])
  })

  it('o ofertă acceptată închide golul ei', () => {
    const s = setup()
    const f = fan(s, MATEI)
    s.offers.set('o:transport', accepted(f.id, 'transport'))
    s.offers.set('o:declined', { ...accepted(f.id, 'fast_lane'), id: 'o:declined', status: 'declined' })
    expect(planGaps(s, f.id)).toEqual(['cazare', 'fast_lane', 'upgrade'])
  })

  it('upgrade doar dacă un bilet are upgrade-uri disponibile', () => {
    const s = setup()
    const f = fan(s, IOANA)
    for (const t of s.tickets.values()) s.tickets.set(t.barcode, { ...t, available_upgrades: [] })
    expect(planGaps(s, f.id)).toEqual(['transport', 'cazare', 'fast_lane'])
  })

  it('fără bilet sau cu fan necunoscut nu există goluri', () => {
    const s = setup()
    expect(planGaps(s, 'fan:demo')).toEqual([])
    expect(planGaps(s, 'nu-exista')).toEqual([])
  })

  it('se poate cere și după e-mail', () => {
    const s = setup()
    expect(planGaps(s, IOANA)).toHaveLength(4)
  })
})
