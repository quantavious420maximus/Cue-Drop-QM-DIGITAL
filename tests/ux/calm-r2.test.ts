import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Funnel } from '../../src/components/bucla/tables'
import { ActionRow, ActionRows, Fold, MoreOptions } from '../../src/components/ds/calm'
import { StatRow } from '../../src/components/ds/page'
import { FigureRow } from '../../src/components/studio/workspace'
import { DICT, translator } from '../../src/lib/i18n'
import { calm } from '../../src/lib/i18n/dict/calm'

const read = (f: string): string => readFileSync(f, 'utf8')

describe('modelul calm, runda 2: piesele comune', () => {
  it('cuvintele noi există în ambele limbi, fără linie lungă de pauză, iar engleza nu are diacritice românești', () => {
    const keys = Object.keys(calm.ro) as (keyof typeof calm.ro)[]
    expect(keys.length).toBeGreaterThan(10)
    for (const k of keys) {
      expect(calm.en[k], k).toBeTruthy()
      expect(`${calm.ro[k]} ${calm.en[k]}`, k).not.toMatch(/[—–]/)
      expect(calm.en[k], k).not.toMatch(/[ăâîșțĂÂÎȘȚ]/)
    }
    expect(DICT.ro['calm.about']).toBe('Despre această pagină')
    expect(DICT.ro['calm.more']).toBe('Mai multe opțiuni')
  })

  it('un rând pliat ține conținutul în pagină, închis, cu numele și numărul lui', () => {
    const html = renderToStaticMarkup(createElement(Fold, { title: 'Reguli confirmate', meta: 26, titleId: 'ok', ...{ 'data-testid': 'x' } }, createElement('p', null, 'conținut')))
    expect(html).toMatch(/^<details[^>]*data-testid="x"/)
    expect(html).not.toMatch(/<details[^>]* open/)
    expect(html).toContain('<span id="ok" class="ds-foldrow-title">Reguli confirmate</span>')
    expect(html).toContain('26')
    expect(html).toContain('conținut')
    expect(renderToStaticMarkup(createElement(Fold, { title: 'a', open: true }, 'b'))).toMatch(/<details[^>]* open/)
  })

  it('un rând cu o singură acțiune și câmpurile opționale sub o linie', () => {
    const rows = renderToStaticMarkup(createElement(ActionRows, null, createElement(ActionRow, { title: 'Vârsta minimă', sub: '16 și 18', tone: 'urgent', action: createElement('button', null, 'Rezolvă') })))
    expect(rows).toContain('<ul class="ds-actrows">')
    expect(rows).toContain('data-tone="urgent"')
    expect(rows.match(/<button/g)).toHaveLength(1)
    const more = renderToStaticMarkup(createElement(MoreOptions, { label: 'Mai multe opțiuni' } as Parameters<typeof MoreOptions>[0], createElement('input', { name: 'tasks' })))
    expect(more).toContain('<summary>Mai multe opțiuni</summary>')
    expect(more).toContain('name="tasks"')
    expect(more).not.toMatch(/<details[^>]* open/)
  })

  it('o cifră e un număr și o etichetă: explicația e pe hover, nu sub cifră', () => {
    const stat = renderToStaticMarkup(createElement(StatRow, { kpi: true, stats: [{ label: 'Confirmate', value: 26, hint: 'în vigoare' }] }))
    expect(stat).toContain('title="în vigoare"')
    expect(stat).not.toContain('>în vigoare<')
    const fig = renderToStaticMarkup(createElement(FigureRow, { figures: [{ label: 'De verificat', value: 1, detail: 'clipuri cu salt suspect' }] }))
    expect(fig).toContain('title="clipuri cu salt suspect"')
    expect(fig).toContain('<span class="sr-only">clipuri cu salt suspect</span>')
  })

  it('treptele Bucla, calm: patru cifre ale linkului în vedere, treptele dinaintea lui pliate, cu aceleași etichete', () => {
    const t = translator('ro')
    const block = { origin: 'urmarit', top: { holders: 8, joined: 1, campaign_clips: 74, clips_made: 2, clips_approved: 1, clips_live: 1 }, totals: { opens: 5, carts: 3, orders: 2, value: 12900 }, conversions: [], by_clip: [], by_song: [], by_artist: [], by_campaign: [] } as unknown as Parameters<typeof Funnel>[0]['block']
    const html = renderToStaticMarkup(createElement(Funnel, { block, t, lang: 'ro', calm: true, before: t('calm.bu.before') }))
    const [open, folded] = html.split('<details')
    for (const k of ['bu.k.opens', 'bu.k.carts', 'bu.k.orders', 'bu.k.value'] as const) expect(open).toContain(t(k))
    for (const k of ['bu.k.holders', 'bu.k.made', 'bu.k.approved'] as const) expect(folded).toContain(t(k))
    expect(open.match(/ds-stat-value/g)).toHaveLength(4)
    // the full row is unchanged for the demo history, where every figure keeps its tag in view
    expect(renderToStaticMarkup(createElement(Funnel, { block, t, lang: 'ro' })).match(/ds-stat-value/g)).toHaveLength(9)
  })
})

describe('modelul calm, runda 2: paginile', () => {
  it('/start: o frază, trei drumuri de intrare, un singur buton principal, tabelul pliat', () => {
    const page = read('src/app/start/page.tsx')
    expect(page).toContain("<Intro text={t('start.p1')} more={t('calm.about')}>")
    for (const id of ['start-ways', 'start-control', 'start-remote', 'start-stage', 'start-table', 'start-reset', 'start-skip', 'start-links']) expect(page, id).toContain(`data-testid="${id}"`)
    expect(page.match(/TourStartButton primary/g)).toHaveLength(1)
    expect(page).toContain('<Fold titleId="real-model-demo"')
    expect(page).not.toContain('variant="primary"')
  })

  it('/regie: patru taburi la orice lățime, un scenariu are o acțiune în vedere și restul în meniu', () => {
    const page = read('src/app/regie/page.tsx')
    expect(page).toContain('<SectionTabs\n        always')
    for (const id of ["id: 'scenarii'", "id: 'comutatoare'", "id: 'date'", "id: 'prezentare'"]) expect(page).toContain(id)
    for (const id of ['regie-remote', 'regie-stage', 'ops-status-link', 'ops-owner-only', 'emitter-switched-off', 'progres', 'regie-waiting']) expect(page, id).toContain(`data-testid="${id}"`)
    const forms = read('src/app/regie/forms.tsx')
    expect(forms).toContain('<MoreMenu')
    expect(forms).toContain('value="automat"')
    expect(forms).toContain('value="manual"')
    expect(read('src/components/ds/section-tabs.tsx')).toContain("data-always={always ? '' : undefined}")
    expect(read('src/styles/ds.css')).toContain('.ds-tabsect[data-always] > section:not([data-active]) { display: none; }')
  })

  it('paginile consolei spun o frază sus și pliază restul sub „Despre această pagină”', () => {
    for (const f of ['juridic', 'integrare', 'clipuri', 'bucla', 'frontrow', 'mesaj-artist', 'recomandari', 'suport', 'lansare', 'anti-frauda', 'creierul', 'qm', 'surse', 'jurnal', 'decizii']) {
      expect(read(`src/app/consola/${f}/page.tsx`), f).toContain("t('calm.about')")
    }
    for (const f of ['src/app/qr/page.tsx', 'src/app/program/page.tsx', 'src/app/regie/stare/page.tsx']) expect(read(f), f).toContain("t('calm.about')")
  })

  it('secțiunile secundare sunt rânduri pliate, cu test id-urile lor', () => {
    const integ = read('src/app/consola/integrare/page.tsx')
    for (const id of ['adds', 'standin', 'outbox', 'not']) expect(integ, id).toMatch(new RegExp(`\\{folded\\(\\s*'${id}'`))
    for (const id of ['flow', 'from', 'recent']) expect(integ, id).toMatch(new RegExp(`\\{section\\(\\s*'${id}'`))
    expect(integ).toContain('data-testid="integ-surse-link"')
    const jur = read('src/app/consola/juridic/page.tsx')
    expect(jur).toContain('<Fold titleId="ok"')
    expect(jur).toContain('<Fold titleId="up"')
    expect(read('src/app/consola/surse/page.tsx')).toContain('<Fold titleId="scheme"')
    expect(read('src/app/consola/bucla/page.tsx')).toContain('data-testid="bucla-csv"')
  })

  it('formularele țin deschis doar ce e obligatoriu', () => {
    for (const f of ['src/app/consola/decizii/forms.tsx', 'src/app/consola/juridic/forms.tsx', 'src/app/consola/lansare/forms.tsx', 'src/app/consola/recomandari/forms.tsx']) expect(read(f), f).toContain("<MoreOptions label={t('calm.more')}")
    const dec = read('src/app/consola/decizii/forms.tsx')
    const [open, more] = [dec.slice(0, dec.indexOf('<MoreOptions')), dec.slice(dec.indexOf('<MoreOptions'), dec.indexOf('</MoreOptions>'))]
    for (const name of ['name="what"', 'name="proposed_by"', 'name="options"']) expect(open).toContain(name)
    for (const name of ['name="where"', 'name="based_on"', 'name="tasks"']) expect(more).toContain(name)
  })
})
