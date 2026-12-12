import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { OfferCards } from '../../src/components/recomandari/offer-cards'
import { SlotRecomandari } from '../../src/components/slots'
import { list } from '../../src/domain/journal'
import { getTwinStore } from '../../src/twin/context'

const render = async (email: string) => renderToStaticMarkup(await SlotRecomandari({ email }))

describe('SlotRecomandari în „Biletul meu”', () => {
  it('titlul „Îți lipsește” și cel mult trei carduri cu motiv, preț pentru grup și cele două răspunsuri', async () => {
    const html = await render('matei.dragan@example.test')
    expect(html).toContain('Îți lipsește')
    const cards = html.match(/Nu, mulțumesc/g) ?? []
    expect(cards.length).toBeGreaterThanOrEqual(1)
    expect(cards.length).toBeLessThanOrEqual(3)
    expect(html).toContain('Vii din Iași cu încă trei prieteni: mai sunt 8 locuri în autocar.')
    expect(html).toContain('Autocar din Iași')
    expect(html).toContain('Pentru grup: 600 RON (4 × 150 RON)')
    expect(html).toContain('Adaugă')
    expect(html).toContain('Exemplu')
    expect(html).toContain('Stoc și preț de exemplu')
    // only the catalogue's own product name carries a dash
    expect(html.replaceAll('General Access Plus – 5 Days Pass', '')).not.toMatch(/[—–]/)
  })

  it('afișarea se scrie o singură dată în jurnal', async () => {
    const before = list(getTwinStore(), { type: 'offer.shown' }).length
    await render('matei.dragan@example.test')
    await render('matei.dragan@example.test')
    expect(list(getTwinStore(), { type: 'offer.shown' }).length).toBe(before)
  })

  it('un e-mail necunoscut sau fără bilet nu primește nimic', async () => {
    expect(renderToStaticMarkup(await SlotRecomandari({ email: 'nimeni@example.test' }))).toBe('')
    expect(renderToStaticMarkup(await SlotRecomandari({ email: 'fan.demo@example.test' }))).toBe('')
  })
})

describe('OfferCards', () => {
  it('un singur bilet arată prețul simplu și fără insignă de exemplu pentru un articol real', () => {
    const html = renderToStaticMarkup(createElement(OfferCards, { offers: [{ id: 'o1', title: 'Camping Pass', reason: 'Ai un bilet și nu ai încă un loc de dormit.', quantity: 1, unit_price: 40875, example: false }] }))
    expect(html).toContain('Preț: 408,75 RON')
    expect(html).not.toContain('Exemplu')
  })

  it('fără oferte nu se desenează nimic', () => {
    expect(renderToStaticMarkup(createElement(OfferCards, { offers: [] }))).toBe('')
  })
})
