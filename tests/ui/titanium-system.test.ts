import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { NAV_GROUPS, TOOLS } from '../../src/lib/nav'

vi.mock('next/navigation', () => ({ usePathname: () => '/consola/studio/jackpot', useRouter: () => ({ refresh: () => undefined, push: () => undefined }) }))

const read = (f: string): string => readFileSync(f, 'utf8')
const ds = read('src/styles/ds.css')
const acum = read('src/components/control/acum.css')
const titaniumB = read('src/components/console/titanium-b.css')
const workspace = read('src/components/studio/workspace.tsx')

/**
 * Wave D2 was built by four groups at once, each with a local copy of the page frame. Wave D3 made them one system. These checks keep it one:
 * the same panel beside the content from the same width, the same row of numbers, one breadcrumb.
 */
describe('Titanium Dark: paginile celor patru grupuri sunt un singur sistem', () => {
  it('panoul din dreapta are aceeași lățime și trece sub conținut la aceeași lățime de ecran, pe toate paginile', () => {
    const cols = 'grid-template-columns: minmax(0, 1fr) minmax(17rem, 20.5rem)'
    // the shared frame (ds-split), the pages of „Acum” (ac-cols) and the pages of people, access and money (tb-work)
    expect(ds).toMatch(new RegExp(`@media \\(min-width: 85rem\\) \\{\\s*\\.ds-split\\[data-aside\\] \\{ ${cols.replace(/[()]/g, '\\$&')}`))
    expect(acum).toContain(`@media (min-width: 85rem) { .ac-cols { ${cols}; }`)
    expect(titaniumB).toMatch(new RegExp(`@media \\(min-width: 85rem\\) \\{\\s*\\.tb-work\\[data-aside='side'\\] \\{ ${cols.replace(/[()]/g, '\\$&')}`))
    // the pages of „Fani și conținut” use the shared frame itself
    expect(workspace).toContain("cx('ds-split', className)")
    for (const css of [acum, titaniumB]) expect(css).not.toMatch(/min-width: (75|80|90)rem/)
  })

  it('rândul de cifre are aceeași mărime peste tot: 31 px, aceeași căptușeală, aceeași înălțime', () => {
    expect(ds).toContain('.ds-stats[data-kpi] > .ds-stat { gap: 0.2rem; min-height: 6.25rem; padding: 0.9rem 1.1rem; }')
    expect(ds).toContain('.ds-stats[data-kpi] .ds-stat-value { font-size: 1.9375rem; line-height: 2.25rem; }')
    expect(acum).toContain('.ac-kpi { display: grid; align-content: start; gap: 0.2rem; min-width: 0; min-height: 6.25rem; padding: 0.9rem 1.1rem; }')
    expect(acum).toContain('.ac-kpi-value { font-size: 1.9375rem; line-height: 2.25rem;')
    // people, access and money: the shared row itself (StatRow kpi); fans and content: the same classes
    for (const f of ['oameni', 'acreditari', 'structura', 'firme', 'venituri', 'parteneri', 'logistica', 'raport']) expect(read(`src/app/consola/${f}/page.tsx`), f).toMatch(/kpi className="tb-kpis"/)
    expect(workspace).toContain('data-kpi=""')
    expect(titaniumB).not.toMatch(/\.tb-kpis \.ds-stat-value \{ font-size: 1\.75rem/)
  })

  it('capul unui panou are aceeași căptușeală și același titlu de 19 px în cele trei foi locale', () => {
    expect(ds).toContain('.ds-panel { display: grid; align-content: start; gap: 0.9rem; min-width: 0; padding: 1.1rem 1.15rem 1.15rem; }')
    expect(acum).toContain('padding: 1.1rem 1.15rem 0.9rem; }')
    expect(titaniumB).toContain('padding: 1.1rem 1.15rem 0.9rem; }')
    expect(workspace).toContain("cx('ds-card ds-panel', className)")
    expect(workspace).toContain('className="ds-panel-title"')
  })

  it('acțiunile din capul paginii stau la înălțimea titlului, pe orice pagină', () => {
    expect(ds).toContain('.ds-pagehead { align-items: flex-start; }')
    expect(acum).not.toContain('.ds-pagehead-action .ds-btn')
  })

  it('o singură firimitură: pagina o randează la ea (fără scripturi rămâne acolo), iar bara de sus are locul care o primește', async () => {
    const { Breadcrumb } = await import('../../src/components/ds/page')
    const html = renderToStaticMarkup(createElement(Breadcrumb, { items: [{ label: 'Studio', href: '/consola/studio' }, { label: 'Jackpot UGC' }] }))
    expect(html).toContain('<nav aria-label="Pagina" class="ds-crumbs">')
    expect(html).toMatch(/<a href="\/consola\/studio">Studio<\/a>/)
    expect(html).toMatch(/aria-current="page">Jackpot UGC</)
    const { ShellTopbar } = await import('../../src/components/shell/shell-topbar')
    const bar = renderToStaticMarkup(createElement(ShellTopbar, { groups: NAV_GROUPS, tools: TOOLS }))
    expect(bar).toContain('data-crumb-slot=""')
    // the slot stands beside the bar's own navigation, never inside it (a navigation inside a navigation)
    expect(bar).toMatch(/<\/nav><div class="ds-shellbar-pagecrumbs" data-crumb-slot=""><\/div>/)
    // under a bar the copy of the page is out of sight until the bar has taken it, and the bar hides its own „where you are” then
    expect(ds).toContain('html:not([data-pane]) .ds-shellbar ~ * .ds-pagehead .ds-crumbs { display: none; }')
    expect(ds).toContain('.ds-shellbar-crumbs:has(+ .ds-shellbar-pagecrumbs:not(:empty)) .ds-shellbar-here { display: none; }')
    expect(ds).not.toMatch(/\.ds-shellbar-crumbs \{ visibility: hidden; \}/)
  })

  it('o confirmare are titlu, un rând liniștit, buton de închidere și păstrează ieșirea sigură', () => {
    const dialog = read('src/components/ds/confirm-dialog.tsx')
    expect(dialog).toContain('subtitle?: ReactNode')
    expect(dialog).toContain('data-testid="dialog-close"')
    expect(dialog).toContain("label={t('sheet.close')}")
    // the focus still goes to the safe button, not to the close button
    expect(dialog).toContain("querySelector<HTMLElement>('[data-cancel]')?.focus()")
  })

  it('tabelul nu lățește pagina și butonul „mai multe rânduri” e doar al telefonului', () => {
    expect(ds).toContain('.ds-table-more, .ds-btn.ds-table-more { display: none; }')
    expect(ds).toMatch(/@media \(min-width: 40\.0625rem\) \{ \.ds-table-wrap \{ position: relative; overflow-x: auto;/)
  })

  it('fără linii lungi în fișierele acestui val', () => {
    for (const f of ['src/components/ds/crumb-slot.tsx', 'src/components/ds/confirm-dialog.tsx', 'src/components/studio/workspace.tsx', 'src/components/control/acum.css', 'src/components/console/titanium-b.css']) expect(read(f), f).not.toMatch(/[—–]/)
  })
})
