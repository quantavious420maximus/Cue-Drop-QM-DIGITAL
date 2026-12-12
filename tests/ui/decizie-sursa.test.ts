import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { DecisionRecord } from '../../src/components/harta/decision-card'
import { writeIngest } from '../../src/domain/ingest/config'
import { recordDecision } from '../../src/domain/structura/decisions'
import { decisionRow } from '../../src/domain/structura/decision-view'
import type { Lang } from '../../src/lib/i18n/lang'
import { controlStore } from '../control/helpers'

/** UX-002, leak 2: the record of a decision shows the source of the numbers at the moment it was taken, from the record, in both languages. */

const NOW = new Date('2026-12-03T10:00:00Z')

function taken(source: 'simulator' | 'live') {
  const s = controlStore()
  writeIngest(s, { source })
  const post = [...s.posts.values()][0]
  const d = recordDecision(s, { what: 'Deschide o poartă', where_work_point_id: 'poarta-1', proposed_by_post_id: post.id, based_on: 'Coada de la poartă.', options: [{ label: 'Deschide', consequence: '' }], decided_by_post_id: post.id, chosen: 'Deschide', why: 'Coadă mare.', changed: 'Poartă deschisă', source: 'test', by: 'owner' }, NOW)
  return { s, d }
}
const html = (source: 'simulator' | 'live', lang: Lang): string => {
  const { s, d } = taken(source)
  return renderToStaticMarkup(createElement(DecisionRecord, { row: decisionRow(s, d), lang }))
}

describe('decizie: sursa datelor vine din înregistrare', () => {
  it('cu sursa Live scrie „Date live” / “Live data”, niciodată „simulate”', () => {
    const ro = html('live', 'ro')
    expect(ro).toContain('data-source="live"')
    expect(ro).toContain('Date live')
    expect(ro).not.toMatch(/simulat/i)
    const en = html('live', 'en')
    expect(en).toContain('Live data')
    expect(en).not.toMatch(/simulated/i)
  })

  it('cu sursa simulată scrie „Date simulate” / “Simulated data”', () => {
    expect(html('simulator', 'ro')).toContain('Date simulate')
    expect(html('simulator', 'en')).toContain('Simulated data')
    expect(html('simulator', 'en')).toContain('data-source="simulator"')
  })

  it('o înregistrare mai veche, fără sursă, nu primește nicio etichetă: rămâne cu vorbele ei', () => {
    const { s, d } = taken('live')
    const old = { ...d, based_on: 'Event Control (date simulate), problema „x”.' }
    delete old.data_source
    const out = renderToStaticMarkup(createElement(DecisionRecord, { row: decisionRow(s, old), lang: 'en' }))
    expect(out).not.toContain('data-testid="decizie-sursa"')
    expect(out).toContain('Event Control (date simulate)')
  })
})
