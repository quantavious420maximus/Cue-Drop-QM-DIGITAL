import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { NAV, NAV_GROUPS, TOOLS } from '../../src/lib/nav'

vi.mock('next/navigation', () => ({ usePathname: () => '/control', useRouter: () => ({ refresh: () => undefined }) }))

describe('bara laterală a consolei (Event Control)', () => {
  it('starts expanded with localized controls and a label for each icon', async () => {
    const { AppSidebar } = await import('../../src/components/ds/app-sidebar')
    const { LangProvider } = await import('../../src/lib/i18n/client')
    const { DICT } = await import('../../src/lib/i18n')
    for (const lang of ['ro', 'en'] as const) {
      const menu = createElement(AppSidebar, { groups: NAV_GROUPS, tools: TOOLS })
      const localizedMenu = { lang, children: menu }
      const html = renderToStaticMarkup(createElement(LangProvider, localizedMenu))
      expect(html).toContain('data-compact="false"')
      expect(html).toContain(`aria-label="${DICT[lang]['nav.collapse']}" aria-expanded="true"`)
      expect(html).toContain(`aria-label="${DICT[lang]['shell.search.label']}"`)
      expect(html.match(/class="ds-nav-item" data-hint="[^"]+"/g)).toHaveLength(NAV.length + TOOLS.length)
      expect(html.match(/class="ds-sidebar-group-btn" [^>]+data-hint="[^"]+"/g)).toHaveLength(3)
      expect(html).toContain(lang === 'ro' ? '<span>Ansamblu</span>' : '<span>Overview</span>')
      expect(html).toContain(lang === 'ro' ? '<span>Incidente</span>' : '<span>Incidents</span>')
    }
  })

  it('are aceleași legături, în aceeași ordine, cu rândul curent marcat o singură dată', async () => {
    const { AppSidebar } = await import('../../src/components/ds/app-sidebar')
    const html = renderToStaticMarkup(createElement(AppSidebar, { groups: NAV_GROUPS, tools: TOOLS }))
    const links = [...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1])
    expect(links).toEqual([...NAV, ...TOOLS].map((n) => n.href))
    const labels: Record<string, string> = { harta: 'Ansamblu', 'ce-arde-azi': 'Incidente' }
    for (const n of [...NAV, ...TOOLS]) expect(html).toContain(`<span>${(labels[n.slug] ?? n.label).replaceAll('&', '&amp;')}</span>`)
    expect(html.match(/aria-current="page"/g)).toHaveLength(1)
    expect(html).toMatch(/aria-current="page"[^>]*href="\/control"|href="\/control"[^>]*aria-current="page"/)
  })

  it('arată direct instrumentele principale și pliază cele trei grupuri de lucru', async () => {
    const { AppSidebar } = await import('../../src/components/ds/app-sidebar')
    const html = renderToStaticMarkup(createElement(AppSidebar, { groups: NAV_GROUPS, tools: TOOLS }))
    for (const g of NAV_GROUPS) {
      const direct = g.id === 'acum' || g.id === 'fani'
      expect(html).toContain(`data-testid="nav-group-${g.id}"`)
      expect(html.includes(`data-testid="nav-group-btn-${g.id}"`)).toBe(!direct)
      expect(html).toMatch(new RegExp(`id="nav-list-${g.id}"[^>]*data-open="${direct}"`))
      if (!direct) expect(html).toContain(`aria-expanded="false" aria-controls="nav-list-${g.id}"`)
    }
    expect(html).toContain('<span>Bilete și vânzări</span>')
    expect(NAV.length).toBe(18)
    expect(html).not.toContain('/consola/artisti')
    expect(html).toMatch(/<a [^>]*data-hint="FrontRow"/)
  })

  it('pagina curentă deschide grupul ei și păstrează accesul direct la instrumentele principale', async () => {
    const nav = await import('next/navigation')
    const spy = vi.spyOn(nav, 'usePathname').mockReturnValue('/consola/venituri')
    const { AppSidebar } = await import('../../src/components/ds/app-sidebar')
    const html = renderToStaticMarkup(createElement(AppSidebar, { groups: NAV_GROUPS, tools: TOOLS }))
    spy.mockRestore()
    expect(html).toMatch(/id="nav-list-bani"[^>]*data-open="true"/)
    expect(html).toMatch(/id="nav-list-acum"[^>]*data-open="true"/)
    expect(html).toMatch(/id="nav-list-fani"[^>]*data-open="true"/)
    expect(html).toMatch(/aria-current="page"[^>]*href="\/consola\/financiar"|href="\/consola\/financiar"[^>]*aria-current="page"/)
  })

  it('pagina de comandă ține de noul aspect doar prin atributul data-ui, iar tokenii nu redefinesc variabilele vechi în afara regulii data-ui', () => {
    // the shell of every organiser page and the root of the app carry the attribute; both layouts use the one shell
    expect(readFileSync('src/components/shell/console-shell.tsx', 'utf8')).toContain('data-ui="apple"')
    expect(readFileSync('src/app/layout.tsx', 'utf8')).toContain('data-ui="apple"')
    for (const f of ['src/app/control/layout.tsx', 'src/app/consola/layout.tsx']) expect(readFileSync(f, 'utf8'), f).toContain('ConsoleShell')
    const tokens = readFileSync('src/styles/tokens.css', 'utf8')
    // every rule that remaps the old variables (--bg, --fg, --accent ...) sits under the wrapper selector
    const remap = tokens.slice(tokens.indexOf(':root:has('))
    expect(remap).toContain("[data-ui='apple']")
    const before = tokens.slice(0, tokens.indexOf(':root:has('))
    expect(before).not.toMatch(/^\s*--(bg|bg-2|bg-3|fg|muted|accent|accent-fg|border|error|success|warn):/m)
    expect(before).not.toContain('color-scheme')
  })

  it('fără em sau en dash în fișierele noi', () => {
    for (const f of ['src/styles/tokens.css', 'src/styles/ds.css', 'src/components/ds/app-sidebar.tsx']) expect(readFileSync(f, 'utf8'), f).not.toMatch(/[—–]/)
  })
})
