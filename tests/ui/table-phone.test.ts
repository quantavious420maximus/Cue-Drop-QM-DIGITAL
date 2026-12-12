import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({ usePathname: () => '/consola/firme', useRouter: () => ({ refresh: () => undefined }) }))

import { Table, Td, Th } from '../../src/components/ds/table'

const head = h('thead', null, h('tr', null, h(Th, null, 'Firmă'), h(Th, null, 'Tip'), h(Th, { num: true }, 'Total')))

describe('tabelul pe telefon: o listă grupată, fără efecte', () => {
  it('scrie numele coloanei pe fiecare celulă în afară de prima, la randare (nu după montare)', () => {
    const html = renderToStaticMarkup(h(Table, null, head, h('tbody', null, [h('tr', { key: 'a' }, h(Td, null, 'Paza'), h(Td, null, 'Pază'), h(Td, { num: true }, '12'))])))
    expect(html).toContain('<td class="">Paza</td>')
    expect(html).toContain('<td data-label="Tip" class="">Pază</td>')
    expect(html).toContain('data-label="Total"')
  })

  it('rolurile ajung pe celule, iar `labelled` cere numele coloanei în fața unei celule meta', () => {
    const html = renderToStaticMarkup(h(Table, null, head, h('tbody', null, [h('tr', { key: 'a' }, h(Td, { role: 'primary' }, 'Paza'), h(Td, { role: 'meta', labelled: true }, 'Pază'), h(Td, { num: true, role: 'value' }, '12'))])))
    expect(html).toContain('data-role="primary"')
    expect(html).toMatch(/<td data-label="Tip" class="" data-role="meta" data-show-label="">Pază<\/td>/)
    expect(html).toMatch(/data-num="" data-role="value"/)
    // a number does not become the value by itself: a row may have several numbers and only one can be the value
    expect(renderToStaticMarkup(h(Td, { num: true }, '1'))).not.toContain('data-role')
  })

  it('`className` merge pe suprafața din jurul tabelului, `bare` îi scoate chenarul, iar limita de pe telefon aduce butonul pentru rest', () => {
    const rows = Array.from({ length: 12 }, (_, i) => h('tr', { key: i }, h(Td, null, `r${i}`)))
    const html = renderToStaticMarkup(h(Table, { className: 'mt-4', bare: true, phoneLimit: 10, search: true, 'aria-label': 'Firme' }, head, h('tbody', null, rows)))
    expect(html).toMatch(/<div class="ds-table-wrap mt-4" data-bare="">/)
    expect(html).toMatch(/<table aria-label="Firme" class="ds-table" data-phone-limit="10" data-collapsed="">/)
    expect(html).toContain('data-testid="table-search"')
    expect(html).toMatch(/data-testid="table-more">Arată încă 2</)
  })

  it('un rând care vine din componenta lui rămâne neatins (CSS îl așază oricum)', () => {
    const Row = () => h('tr', null, h(Td, null, 'x'), h(Td, null, 'y'))
    const html = renderToStaticMarkup(h(Table, null, head, h('tbody', null, h(Row))))
    expect(html).toContain('<td class="">y</td>')
  })
})
