import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { Breadcrumb, DefList, LinkTabs, Notice, PageHeader, Page, StatRow, Stepper, Timeline } from '../../src/components/ds/page'

vi.mock('next/link', () => ({ default: ({ children, ...rest }: { children?: unknown; href: string }) => createElement('a', rest, children as never) }))

const html = (el: Parameters<typeof renderToStaticMarkup>[0]) => renderToStaticMarkup(el)

describe('componentele de pagină ale sistemului', () => {
  it('antetul are titlul, o linie de explicație și acțiunea principală în dreapta', () => {
    const out = html(createElement(PageHeader, { title: 'Facturi', subtitle: 'Ce e de plătit', action: createElement('button', null, 'Nou') }))
    expect(out).toContain('<h1 class="ds-pagehead-title">Facturi</h1>')
    expect(out).toContain('ds-pagehead-sub')
    expect(out).toMatch(/ds-pagehead-action[^>]*><button>Nou/)
  })

  it('subtitlul poate purta conținut de tip bloc (details, paragraf) fără să fie un <p>, altfel hidratarea cade', () => {
    const sub = createElement('details', null, createElement('summary', null, 'Cum merge'), createElement('p', null, 'Explicație'))
    const out = html(createElement(PageHeader, { title: 'Juridic', subtitle: sub }))
    expect(out).toContain('<div class="ds-pagehead-sub"><details>')
    expect(out).not.toMatch(/<p class="ds-pagehead-sub"/)
    // no <p> is open when the <details> starts
    expect(out.slice(0, out.indexOf('<details>')).match(/<p[ >]/g) ?? []).toHaveLength(0)
  })

  it('containerul poartă lățimea din scara de tokeni și, la cerere, intrarea eșalonată', () => {
    const out = html(createElement(Page, { width: 'narrow', stagger: true }))
    expect(out).toContain('<main class="ds-container ds-stagger" data-width="narrow">')
    expect(html(createElement(Page, { as: 'div' }))).toContain('<div class="ds-container"')
  })

  it('pașii: cel făcut, cel curent și cel viitor se deosebesc și numai unul e „step”', () => {
    const out = html(createElement(Stepper, { steps: ['Coș', 'Plată', 'Confirmare'], current: 1 }))
    expect(out.match(/data-state="done"/g)).toHaveLength(1)
    expect(out.match(/aria-current="step"/g)).toHaveLength(1)
    expect(out.match(/data-state="todo"/g)).toHaveLength(1)
  })

  it('firul de pagini marchează ultima pagină, iar celelalte sunt legături', () => {
    const out = html(createElement(Breadcrumb, { items: [{ label: 'Structura', href: '/consola/structura' }, { label: 'Constructor' }] }))
    expect(out).toContain('href="/consola/structura"')
    expect(out).toContain('aria-current="page">Constructor')
  })

  it('statisticile, lista de definiții, cronologia, mesajul și filtrele se desenează', () => {
    expect(html(createElement(StatRow, { stats: [{ label: 'Intrați', value: '10', detail: 'azi' }] }))).toContain('ds-stat-value')
    expect(html(createElement(DefList, { items: [{ term: 'Comanda', value: 'SCN-1' }] }))).toContain('<dt>Comanda</dt>')
    expect(html(createElement(Timeline, { items: [{ title: 'A', tone: 'scarlet' }] }))).toContain('data-tone="scarlet"')
    expect(html(createElement(Notice, { tone: 'ok' }, 'Gata'))).toContain('data-tone="ok"')
    expect(html(createElement(LinkTabs, { label: 'Filtru', items: [{ href: '/a', label: 'A', current: true }] }))).toContain('aria-current="page"')
  })
})

describe('confirmările care distrug ceva trec prin dialogul cu perdea', () => {
  const read = (f: string) => readFileSync(f, 'utf8')
  it('ștergerea din constructor, retragerea acordului, respingerea cu motiv și „de la zero”', () => {
    for (const f of ['src/components/console/org-builder.tsx', 'src/app/artist/[act]/studio-card.tsx', 'src/components/studio/action-form.tsx', 'src/app/reset-button.tsx']) expect(read(f), f).toContain('ConfirmDialog')
    const dialog = read('src/components/ds/confirm-dialog.tsx')
    expect(dialog).toContain('ds-scrim')
    expect(dialog).toContain('role="alertdialog"')
    expect(dialog).toContain("e.key === 'Escape'")
  })
})
