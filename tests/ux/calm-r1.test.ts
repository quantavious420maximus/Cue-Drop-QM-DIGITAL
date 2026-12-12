import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { DICT } from '../../src/lib/i18n'

vi.mock('next/link', () => ({ default: ({ href, children, ...rest }: { href: string; children: unknown }) => createElement('a', { href, ...rest }, children as never) }))

const read = (f: string): string => readFileSync(f, 'utf8')
const page = (f: string): string => read(`src/app/consola/${f}/page.tsx`)

/** The pages of „Oameni și acces” and „Bani” that carry a row of figures. */
const WITH_FIGURES = ['structura', 'oameni', 'acreditari', 'firme', 'venituri', 'parteneri', 'raport', 'logistica', 'departament/[id]']
/** The pages that had the column of cards „Detalii și acțiuni” on the right. */
const WITH_LINKS = ['structura', 'oameni', 'acreditari', 'poarta', 'evenimente', 'firme', 'venituri', 'parteneri', 'raport', 'logistica']

describe('tiparul calm pe paginile „Oameni și acces” și „Bani”', () => {
  it('rândul de cifre are cel mult patru cifre, iar explicația așteaptă cursorul sau focusul', async () => {
    const { Figures, MAX_FIGURES } = await import('../../src/components/console/calm')
    expect(MAX_FIGURES).toBe(4)
    const stats = [1, 2, 3, 4, 5, 6].map((n) => ({ label: `Cifra ${n}`, value: n, detail: `explicația ${n}` }))
    const html = renderToStaticMarkup(createElement(Figures, { stats, className: 'tb-kpis' }))
    expect((html.match(/class="ds-card ds-stat"/g) ?? []).length).toBe(4)
    expect(html).not.toContain('Cifra 5')
    // the detail is in the page (a screen reader and a print read it) but it is the hint of the tile, shown on hover or focus
    expect(html).toContain('<p class="ds-body tb-hint">explicația 1</p>')
    expect((html.match(/data-hint=""/g) ?? []).length).toBe(4)
    expect((html.match(/tabindex="0"/g) ?? []).length).toBe(4)
    const css = read('src/components/console/titanium-b.css')
    expect(css).toContain('.ds-stats[data-calm] > .ds-stat > .tb-hint { position: absolute;')
    expect(css).toContain('.ds-stats[data-calm] > .ds-stat:is(:hover, :focus-visible) > .tb-hint { opacity: 1;')
  })

  it('o cifră care duce într-un loc al aceleiași pagini e o ancoră simplă, ca să deschidă fila acelui loc', async () => {
    const { Figures } = await import('../../src/components/console/calm')
    const html = renderToStaticMarkup(createElement(Figures, { stats: [{ label: 'Sarcini', value: 9, href: '#sarcini' }] }))
    expect(html).toContain('<a href="#sarcini" class="ds-card ds-stat"')
  })

  it('fiecare pagină cu cifre folosește rândul calm și nu trece de patru', () => {
    for (const f of WITH_FIGURES) {
      const src = page(f)
      expect(src, f).toMatch(/<Figures\s/)
      expect(src, f).not.toMatch(/<StatRow/)
      const block = src.slice(src.indexOf('<Figures'), src.indexOf('/>', src.indexOf('<Figures')))
      expect((block.match(/\{ label: /g) ?? []).length, f).toBeLessThanOrEqual(4)
    }
  })

  it('coloana de carduri „Detalii și acțiuni” a devenit un rând discret „Vezi și”, la capătul paginii', () => {
    for (const f of WITH_LINKS) {
      const src = page(f)
      expect(src, f).not.toMatch(/<Related\b|<Workspace\b/)
      expect(src, f).toMatch(/<SeeAlso /)
    }
    expect(DICT.ro['calm.also']).toBe('Vezi și')
    expect(DICT.en['calm.also']).toBe('See also')
  })

  it('explicația din capul paginii e o propoziție, restul e sub „Despre această pagină”', () => {
    for (const f of ['structura', 'oameni', 'acreditari', 'poarta', 'evenimente', 'logistica']) expect(page(f), f).toMatch(/subtitle=\{<Lead text=/)
    for (const f of ['venituri', 'parteneri', 'raport']) expect(page(f), f).toMatch(/<How label=\{t\('tb\.about'\)\}/)
    // the words that were moved are still the words of the dictionary
    expect(page('structura')).toContain("t('org.note')")
    expect(page('acreditari')).toContain("t('acr.demo')")
    expect(page('poarta')).toContain("t('acr.demo')")
  })

  it('secțiunile secundare sunt file, una pe ecran', () => {
    for (const f of ['departament/[id]', 'post/[id]', 'venituri', 'raport', 'logistica', 'salarizare', 'structura/constructor']) expect(page(f), f).toMatch(/<CalmTabs/)
    expect(read('src/components/evenimente/readiness-panel.tsx')).toMatch(/<CalmTabs/)
    const tabs = read('src/components/console/calm-tabs.tsx')
    // every panel stays mounted (a form keeps what was typed) and an address that names a section opens its tab
    expect(tabs).toContain('hidden={t.id !== tab}')
    expect(tabs).toContain("window.addEventListener('hashchange', fromHash)")
    expect(tabs).toContain("closest<HTMLElement>('[data-calm-panel]')")
  })

  it('lista de oameni arată căutarea; restul filtrelor stau sub „Filtre” și se deschid singure când unul e pus', () => {
    const src = page('oameni')
    expect(src).toContain('<details className="tb-more basis-full" open={dep !== \'\' || st !== \'\' || demo} data-testid="people-filters">')
    for (const name of ['name="q"', 'name="dep"', 'name="st"', 'name="demo"']) expect(src).toContain(name)
    expect(src).toMatch(/\{filtered && \(\s*<ButtonLink variant="ghost" href="\/consola\/oameni">/)
  })

  it('contractele: șase coloane, un filtru după stare în adresă, o singură acțiune pe rând', () => {
    const src = page('contracte')
    expect((src.match(/<Th[ >]/g) ?? []).length).toBe(6)
    expect(src).toContain("const FILTERS = ['toate', 'ciorna', 'semnat', 'in_derulare', 'incheiat'] as const")
    expect(src).toContain("FILTERS.find((f) => f === q.stare) ?? 'toate'")
    expect((src.match(/<ActionForm /g) ?? []).length).toBe(1)
    // what left the list is on the contract's own page
    for (const key of ['owner_post_id', 'work_point_id', 'terms']) expect(read('src/domain/dosar/registry.ts')).toContain(`${key}: field('accounts'`)
  })

  it('un singur buton principal pe rândurile de facturi: plata nu mai e a doua culoare tare a ecranului', () => {
    expect(page('facturi')).not.toContain('variant="primary"')
  })

  it('cuvintele noi există în ambele limbi și nu au linii de pauză', () => {
    const keys = Object.keys(DICT.ro).filter((k) => k.startsWith('calm.'))
    expect(keys.length).toBeGreaterThan(20)
    for (const k of keys) {
      const key = k as keyof typeof DICT.ro
      expect(DICT.en[key], k).toBeTruthy()
      expect(DICT.ro[key], k).not.toMatch(/[—–]/)
      expect(DICT.en[key], k).not.toMatch(/[—–]/)
    }
  })
})
