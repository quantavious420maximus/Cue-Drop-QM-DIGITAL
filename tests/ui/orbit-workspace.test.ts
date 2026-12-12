import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Figures } from '../../src/components/console/calm'
import { RecordCard } from '../../src/components/ds/record-card'
import { StatRow } from '../../src/components/ds/page'

describe('cardurile comune ale consolei', () => {
  it('păstrează legătura către fila corectă și distinge o sumă de un număr scurt', () => {
    const html = renderToStaticMarkup(createElement(Figures, { stats: [
      { label: 'Transporturi', art: 'truck', value: 6, href: '#transport' },
      { label: 'Încasat', art: 'payment', value: '720.000 RON' },
    ] }))
    expect(html).toMatch(/<a [^>]*href="#transport"[^>]*>.*data-art="truck".*Transporturi.*>6<\/p><\/a>/)
    expect(html).toMatch(/data-wide="true">720.000 RON/)
    expect(html.match(/<a /g)).toHaveLength(1)
  })

  it('separă valorile lipsă de zero și nu repetă identificatorii SVG', () => {
    const html = renderToStaticMarkup(createElement(StatRow, { stats: [
      { label: 'În stoc', art: 'box', value: 0 },
      { label: 'Comandat', art: 'box', value: 'n/a' },
    ] }))
    expect(html).toContain('>0</p>')
    expect(html.match(/data-empty=/g)).toHaveLength(1)
    expect(html).toContain('class="sr-only">n/a')
    const ids = Array.from(html.matchAll(/\bid="([^"]+)"/g), match => match[1])
    expect(ids.length).toBeGreaterThan(1)
    expect(new Set(ids).size).toEqual(ids.length)
  })

  it('arată starea, responsabilul și acțiunea unei sarcini chiar fără ilustrații', () => {
    const html = renderToStaticMarkup(createElement(RecordCard, {
      title: 'Livrare', tag: 'În lucru', meta: 'Echipa A',
      footer: createElement('button', null, 'Finalizează'),
    }))
    expect(html).toContain('<h3>Livrare</h3>')
    expect(html).toContain('În lucru')
    expect(html).toContain('Echipa A')
    expect(html).toContain('<footer><button>Finalizează</button></footer>')
  })
})
