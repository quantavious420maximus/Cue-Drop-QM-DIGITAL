import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DICT } from '../../src/lib/i18n'

/**
 * The product is called „Orbit Nibiru”. The old name „Scena” (always written with a capital, also declined as „Scenei”) must not stay in any
 * dictionary value. The Romanian common noun keeps its place where it means a stage: lowercase („scena mare”, „Starea scenei”, the table
 * `scena_journal`) or a named stage („Scena 1”, „Scena Mare”, „Scena principală”).
 */
const OLD_NAME = /(?<![\p{L}_-])Scen(?:a|ei)(?![\p{L}_-])(?! (?:\d|Mare|Mică|mare|mică|[Pp]rincipală))/u

describe('the product name in the dictionaries', () => {
  it('no value in RO or EN still names the product „Scena”', () => {
    const left = (['ro', 'en'] as const).flatMap((lang) => Object.entries(DICT[lang]).filter(([, v]) => OLD_NAME.test(v)).map(([k, v]) => `${lang} ${k}: ${v}`))
    expect(left).toEqual([])
  })

  it('the rule tells the old product name from the stage', () => {
    expect(OLD_NAME.test('Scena nu cunoaște contul')).toBe(true)
    expect(OLD_NAME.test('Intră în Scena din contul platformei')).toBe(true)
    expect(OLD_NAME.test('ora Scenei la ușă')).toBe(true)
    expect(OLD_NAME.test('Search Scena…')).toBe(true)
    expect(OLD_NAME.test('Cine cântă acum la scena mare?')).toBe(false)
    expect(OLD_NAME.test('Starea scenei')).toBe(false)
    expect(OLD_NAME.test('pe Scena 1 primul act')).toBe(false)
    expect(OLD_NAME.test('Autocar spre Scena Mare')).toBe(false)
    expect(OLD_NAME.test('tabelul scena_journal')).toBe(false)
    expect(OLD_NAME.test('`X-Scena-Producer: <producător>`')).toBe(false)
    expect(OLD_NAME.test('Scenariul de evacuare')).toBe(false)
  })

  it('the new name is the one people read: the slide, the search, the home link, the start page', () => {
    for (const lang of ['ro', 'en'] as const) {
      expect(DICT[lang]['pz.product']).toBe('Orbit Nibiru')
      expect(DICT[lang]['shell.search']).toContain('Orbit Nibiru')
      expect(DICT[lang]['header.home']).toMatch(/^Orbit Nibiru, /)
      expect(DICT[lang]['start.p1']).toMatch(/^Orbit Nibiru (este|is) /)
    }
  })

  it('the page title, the wordmark and the breadcrumb root say Orbit Nibiru', () => {
    expect(readFileSync('src/app/layout.tsx', 'utf8')).toContain("title: 'Orbit Nibiru',")
    expect(readFileSync('src/components/ds/app-sidebar.tsx', 'utf8')).toContain("brand = 'Orbit Nibiru'")
    expect(readFileSync('src/components/shell/shell-topbar.tsx', 'utf8')).toContain("brand = 'Orbit Nibiru'")
    expect(readFileSync('src/components/site-header.tsx', 'utf8')).toContain('>Orbit Nibiru</span>')
  })
})
