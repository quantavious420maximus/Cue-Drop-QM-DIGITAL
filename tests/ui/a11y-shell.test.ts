import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { DICT } from '../../src/lib/i18n'

vi.mock('next/navigation', () => ({ usePathname: () => '/consola/venituri', useRouter: () => ({ refresh: () => undefined, push: () => undefined }) }))

const css = readFileSync('src/styles/ds.css', 'utf8')
const shell = readFileSync('src/components/shell/console-shell.tsx', 'utf8')

describe('trecerea de accesibilitate a stratului comun (UX-020)', () => {
  it('consola are o legătură „Sari la conținut” înaintea meniului, iar ținta ei stă imediat după bara de sus', () => {
    expect(DICT.ro['a11y.skip']).toBe('Sari la conținut')
    expect(DICT.en['a11y.skip']).toBe('Skip to content')
    const link = shell.indexOf('className="ds-skip"')
    const nav = shell.indexOf("<nav aria-label={t('nav.console')}")
    expect(link).toBeGreaterThan(-1)
    expect(link).toBeLessThan(nav)
    expect(shell).toMatch(/href=\{`#\$\{CONTENT_ID\}`\}/)
    // the target takes the focus and is not a stop of its own
    expect(shell).toMatch(/<span id=\{CONTENT_ID\} tabIndex=\{-1\} className="ds-skip-target" \/>/)
    expect(shell.indexOf('<Topbar />')).toBeLessThan(shell.indexOf('ds-skip-target'))
    // out of sight until focused, never display:none (it must stay reachable with Tab)
    const rule = /\.ds-skip \{[^}]*\}/.exec(css)?.[0] ?? ''
    expect(rule).toContain('transform: translateY(-250%)')
    expect(rule).not.toMatch(/display:\s*none|visibility:\s*hidden/)
    expect(css).toMatch(/\.ds-skip:focus, \.ds-skip:focus-visible \{ transform: none; \}/)
  })

  it('un buton arată mereu unde e tastatura: conturul de focus nu poate fi acoperit de umbra variantei', () => {
    const rule = /:root:has\(\[data-ui='apple'\]\) :is\(\.ds-btn, \.ui-btn\):focus-visible \{([^}]*)\}/.exec(css)?.[1] ?? ''
    expect(rule).toMatch(/outline: 2px solid/)
    expect(rule).toMatch(/outline-offset: 2px/)
    // the rule comes after every rule that gives a button variant a shadow of its own
    const at = css.indexOf(":root:has([data-ui='apple']) :is(.ds-btn, .ui-btn):focus-visible")
    expect(at).toBeGreaterThan(css.lastIndexOf("[data-variant='primary']"))
  })

  it('pe un ecran atins, butoanele înguste au 44 px și pe lățime', () => {
    const coarse = css.slice(css.lastIndexOf('@media (pointer: coarse) {'))
    for (const sel of ['.ds-btn.ds-moremenu-btn[data-size]', '.ds-seg-item[lang]', '.ds-account', '.ds-shop-logo', '.ds-linktab']) expect(coarse, sel).toContain(`${sel} { min-width: var(--ds-touch);`)
  })

  it('căutarea dintr-un tabel spune câte rânduri au rămas, într-o regiune de stare', async () => {
    const { TableSearch } = await import('../../src/components/ds/table-tools')
    const html = renderToStaticMarkup(createElement(TableSearch))
    expect(html).toMatch(/<span role="status" class="sr-only" data-testid="table-search-status"><\/span>/)
    expect(DICT.ro['a11y.table.found']).toContain('{n}')
    expect(DICT.en['a11y.table.found']).toContain('{n}')
  })

  it('un popover dă focusul înapoi butonului la Escape și se închide când Tab iese din el', () => {
    const src = readFileSync('src/components/ds/popover.tsx', 'utf8')
    expect(src).toMatch(/querySelector<HTMLElement>\('button\[aria-haspopup\]'\)\?\.focus\(\)/)
    expect(src).toContain("addEventListener('focusout', onFocusOut)")
    expect(src).toContain("removeEventListener('focusout', onFocusOut)")
  })

  it('saltul rapid cu găsire: câmpul spune ce caută, lista are stare, iar fără găsire rămâne cum era', async () => {
    const { ShellTopbar } = await import('../../src/components/shell/shell-topbar')
    const { NAV_GROUPS, TOOLS } = await import('../../src/lib/nav')
    const withFind = renderToStaticMarkup(createElement(ShellTopbar, { groups: NAV_GROUPS, tools: TOOLS, find: async () => [] }))
    expect(withFind).toContain(`aria-label="${DICT.ro['find.label']}"`)
    expect(withFind).toContain('role="status"')
    expect(withFind).not.toContain('quickjump-hit-')
    const plain = renderToStaticMarkup(createElement(ShellTopbar, { groups: NAV_GROUPS, tools: TOOLS }))
    expect(plain).toContain(`aria-label="${DICT.ro['shell.search.label']}"`)
  })
})
