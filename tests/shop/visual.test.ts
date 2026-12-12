import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ProductVisual } from '../../src/components/shop/product-visual'
import { catalogueView } from '../../src/lib/shop'
import { VISUAL_KINDS, visualKindOf } from '../../src/lib/shop-visual'
import { controlStore } from '../control/helpers'

const TICKET_KINDS = ['general', 'plus', 'golden', 'vip', 'ultra', 'ultra-golden', 'party']

describe('imaginile produselor, desenate în proiect', () => {
  it('fiecare tip de bilet și de cazare din catalog primește o imagine potrivită, fără să se amestece grupurile', () => {
    const { tickets, accommodation } = catalogueView(controlStore())
    expect(tickets.length).toBeGreaterThan(5)
    expect(accommodation.length).toBeGreaterThan(5)
    for (const t of tickets) expect(TICKET_KINDS, t.name).toContain(t.visual)
    for (const a of accommodation) expect(TICKET_KINDS, a.name).not.toContain(a.visual)
    expect(new Set(accommodation.map((a) => a.visual)).size).toBeGreaterThanOrEqual(7)
  })

  it('tipurile se deosebesc după nume', () => {
    expect(visualKindOf('BEACH PLEASE 2027: ULTRA VIP + GOLDEN CIRCLE — 5 Days Pass', 'tickets')).toBe('ultra-golden')
    expect(visualKindOf('BEACH PLEASE 2027: ULTRA VIP — 5 Days Pass', 'tickets')).toBe('ultra')
    expect(visualKindOf('BEACH PLEASE 2027: GOLDEN CIRCLE — 5 Days Pass', 'tickets')).toBe('golden')
    expect(visualKindOf('BEACH PLEASE 2027: VIP — 5 Days Pass', 'tickets')).toBe('vip')
    expect(visualKindOf('BEACH PLEASE 2027: General Access Plus – 5 Days Pass', 'tickets')).toBe('plus')
    expect(visualKindOf('BEACH PLEASE 2027: General Access – 5 Days Pass', 'tickets')).toBe('general')
    expect(visualKindOf('Glamping (4 pers)', 'accommodation')).toBe('glamping')
    expect(visualKindOf('Tiny House (by Viewbox Houses)', 'accommodation')).toBe('tiny')
    expect(visualKindOf('Un produs nou', 'tickets')).toBe('general')
    expect(visualKindOf('Un loc nou', 'accommodation')).toBe('camping')
  })

  it('fiecare tip are desenul lui, decorativ, fără imagini de pe alt server', () => {
    for (const kind of VISUAL_KINDS) {
      const html = renderToStaticMarkup(createElement(ProductVisual, { name: 'x', group: 'tickets', kind }))
      expect(html, kind).toContain(`data-visual="${kind}"`)
      expect(html, kind).toContain('aria-hidden="true"')
      expect(html, kind).not.toMatch(/<image|<img|href="http|url\(http|#[0-9a-fA-F]{3,8}"/)
      expect(html.length, kind).toBeGreaterThan(400)
    }
  })
})
