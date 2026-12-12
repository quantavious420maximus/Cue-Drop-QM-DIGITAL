import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { NAV, NAV_GROUPS, TOOLS } from '../../src/lib/nav'

vi.mock('next/navigation', () => ({ usePathname: () => '/consola/venituri', useRouter: () => ({ refresh: () => undefined, push: () => undefined }) }))

describe('bara de sus a consolei (unde ești, salt rapid, limbă)', () => {
  it('spune pagina curentă și are un combobox peste exact intrările meniului primit, nimic în plus', async () => {
    const { ShellTopbar } = await import('../../src/components/shell/shell-topbar')
    const html = renderToStaticMarkup(createElement(ShellTopbar, { groups: NAV_GROUPS, tools: TOOLS }))
    expect(html).toMatch(/aria-current="page"[^>]*>Dashboard financiar</)
    expect(html).toMatch(/role="combobox"/)
    expect(html).toMatch(/aria-expanded="false"/)
    expect(html).toMatch(/aria-autocomplete="list"/)
    const list = /aria-controls="([^"]+)"/.exec(html)?.[1]
    expect(list).toBeTruthy()
    expect(html).toContain(`id="${list}" role="listbox"`)
    const options = [...html.matchAll(/data-testid="quickjump-option-([a-z0-9-]+)"/g)].map((m) => m[1])
    expect(options).toEqual([...NAV, ...TOOLS].flatMap(n => [n.slug, ...n.tabs.slice(1).map(tab => tab.slug)]))
    // the options are not links: the sidebar stays the one list of links of the menu
    expect(html).toContain('data-testid="section-nav"')
    expect(html).toContain('href="/consola/venituri"')
    expect(html).toContain('data-testid="lang-ro"')
  })

  it('o sesiune fără meniu (un post) are bara fără câmpul de căutare, dar cu limba', async () => {
    const { ShellTopbar } = await import('../../src/components/shell/shell-topbar')
    const html = renderToStaticMarkup(createElement(ShellTopbar, { groups: [], tools: [] }))
    expect(html).not.toMatch(/role="combobox"/)
    expect(html).toContain('data-testid="lang-en"')
  })

  it('cu un meniu redus caută numai în ce are sesiunea', async () => {
    const { ShellTopbar } = await import('../../src/components/shell/shell-topbar')
    const some = [{ ...NAV_GROUPS[0], items: NAV_GROUPS[0].items.slice(0, 2) }]
    const html = renderToStaticMarkup(createElement(ShellTopbar, { groups: some, tools: [] }))
    const options = [...html.matchAll(/data-testid="quickjump-option-([a-z0-9-]+)"/g)].map((m) => m[1])
    expect(options).toEqual(some[0].items.flatMap(n => [n.slug, ...n.tabs.slice(1).map(tab => tab.slug)]))
  })

  it('bara laterală poartă evenimentul și sesiunea primite, fără să adauge legături în grupuri', async () => {
    const { AppSidebar } = await import('../../src/components/ds/app-sidebar')
    const html = renderToStaticMarkup(createElement(AppSidebar, { groups: NAV_GROUPS, tools: TOOLS, event: { name: 'Eveniment de probă', detail: 'Undeva', href: null }, user: { role: 'Proprietar', note: 'Date de test' } }))
    expect(html).toContain('data-testid="sidebar-event"')
    expect(html).toContain('Eveniment de probă')
    expect(html).toContain('data-testid="sidebar-user"')
    expect(html).toContain('Proprietar')
    const links = [...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1])
    expect(links).toEqual([...NAV, ...TOOLS].map((n) => n.href))
  })

  it('fără em sau en dash în fișierele barei', () => {
    for (const f of ['src/components/shell/shell-topbar.tsx', 'src/components/control/control.css']) expect(readFileSync(f, 'utf8'), f).not.toMatch(/[—–]/)
  })
})
