import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { NAV, NAV_GROUPS, TOOLS, activeSection, consoleMenu } from '../src/lib/nav'
import { DICT } from '../src/lib/i18n'

const pages = [...NAV, ...TOOLS]
const destinations = pages.flatMap(n => n.tabs.length ? n.tabs : [n])

describe('organiser navigation', () => {
  it('keeps 18 workspaces in five groups, with four separate utilities', () => {
    expect(NAV_GROUPS.map(g => g.items.length)).toEqual([3,4,4,4,3])
    expect(TOOLS.map(n => n.label)).toEqual(['QM Assistant','Setări','Presentation Mode','Profil utilizator'])
    for (const g of NAV_GROUPS) {
      expect(DICT.ro[`nav.group.${g.id}`]).toBe(g.label)
      expect(DICT.en[`nav.group.${g.id}`]).toBeTruthy()
    }
  })
  it('uses unique destinations with pages on disk in both languages', () => {
    expect(new Set(destinations.map(n => n.href)).size).toBe(destinations.length)
    expect(new Set(destinations.map(n => n.slug)).size).toBe(destinations.length)
    for (const d of destinations) {
      expect(d.en && d.label).toBeTruthy()
      expect(existsSync('src/app' + d.href.split('#')[0] + '/page.tsx'), d.href).toBe(true)
    }
  })
  it.each([
    ['/control', 'harta'], ['/consola/oameni/23','structura'], ['/consola/post/15','structura'],
    ['/consola/jurnal/42','ce-arde-azi'], ['/consola/contracte/44','facturi'], ['/consola/venituri','financiar'],
    ['/consola/bucla','frontrow'], ['/consola/qm','evenimente'], ['/consola/studio/fani/abc','studio'],
    ['/consola/stoc','logistica'], ['/echipa','structura'], ['/consola/poarta','acreditari'],
  ])('selects the parent workspace of %s', (url, slug) => {
    expect(pages[activeSection(pages,url)!.index].slug).toBe(slug)
  })
  it('filters hidden departments and owner-only previews even inside a workspace', () => {
    const { groups, tools } = consoleMenu(new Set(['financiar','juridic','suport']), false)
    const allowed = [...groups.flatMap(g => g.items), ...tools]
    for (const url of ['/consola/juridic','/consola/venituri','/consola/suport','/frontrow']) {
      expect(activeSection(allowed,url)).toBeNull()
      expect(activeSection(pages,url)).not.toBeNull()
    }
  })
})
