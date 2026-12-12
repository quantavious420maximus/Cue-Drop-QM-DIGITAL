import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createElement, type ComponentProps } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ExploreGrid } from '../../src/components/fanstudio/explore-grid'
import { Gallery } from '../../src/components/fanstudio/gallery'
import { matchTemplate } from '../../src/domain/fanstudio/search'
import { TEMPLATE_IDS, templatesFor } from '../../src/domain/fanstudio/templates'
import { fanstudio } from '../../src/lib/i18n/dict/fanstudio'
import { LangProvider } from '../../src/lib/i18n/client'
import type { Lang } from '../../src/lib/i18n/lang'

const inLang = (lang: Lang, el: ReturnType<typeof createElement>) => renderToStaticMarkup(createElement(LangProvider, { lang } as ComponentProps<typeof LangProvider>, el))

describe('grila de șabloane', () => {
  const fans = templatesFor('fan', ['montaj-ritm', 'clip-campanie', 'vertical'])
  const html = inLang('ro', createElement(ExploreGrid, { templates: fans, base: '/frontrow/studio' }))
  it('un card pe șablon, cu clipul exemplu fără sunet și numele lui', () => {
    expect(html.match(/data-testid="fs-template"/g)).toHaveLength(3)
    expect(html).toContain('src="/studio/exemple/vertical.mp4"')
    expect(html).toContain('muted')
    expect(html).toContain('Vertical din orizontal')
    expect(html).toContain('href="/frontrow/studio/vertical"')
    expect(html).not.toContain('Mesajul artistului')
  })
  it('clipurile nu pornesc singure pe server: le pornește clientul, doar fără „reduce motion”', () => {
    expect(html).not.toContain('autoplay')
    expect(html).toContain('poster="/studio/exemple/vertical.jpg"')
  })
  it('în engleză', () => {
    expect(inLang('en', createElement(ExploreGrid, { templates: fans, base: '/x' }))).toContain('Horizontal to vertical')
  })
})

describe('bara „Ce vrei să faci?”', () => {
  it('găsește șablonul după cuvinte, în ambele limbi', () => {
    expect(matchTemplate('vertical', TEMPLATE_IDS)).toBe('vertical')
    expect(matchTemplate('vreau un montaj pe ritm', TEMPLATE_IDS)).toBe('montaj-ritm')
    expect(matchTemplate('beat edit', TEMPLATE_IDS)).toBe('montaj-ritm')
    expect(matchTemplate('clip pentru campanie', TEMPLATE_IDS)).toBe('clip-campanie')
    expect(matchTemplate('tiktok din orizontal', TEMPLATE_IDS)).toBe('vertical')
    expect(matchTemplate('mesaj de la artist', TEMPLATE_IDS)).toBe('mesaj-artist')
    expect(matchTemplate('mesaj de la artist', ['vertical'])).toBeNull()
    expect(matchTemplate('   ', TEMPLATE_IDS)).toBeNull()
  })
})

describe('galeria', () => {
  it('fiecare clip cu starea lui; respins arată motivul; doar aprobat are descărcare', () => {
    const html = inLang('ro', createElement(Gallery, { teamView: false, items: [
      { id: 'a', templateId: 'vertical', status: 'asteapta' },
      { id: 'b', templateId: 'vertical', status: 'respins', reason: 'Sunet prea încet' },
      { id: 'c', templateId: 'montaj-ritm', status: 'aprobat', downloadHref: '/api/studio/download/c', aiLabel: true },
    ] }))
    expect(html).toContain('Așteaptă aprobarea')
    expect(html).toContain('Sunet prea încet')
    expect(html.match(/href="\/api\/studio\/download\//g)).toHaveLength(1)
    expect(html).toContain('Conținut generat automat')
  })
  it('galeria goală spune de ce și ce urmează', () => {
    const html = inLang('ro', createElement(Gallery, { teamView: false, items: [] }))
    expect(html).toContain('data-testid="fs-gallery-empty"')
  })
})

describe('textele studioului', () => {
  it('aceleași chei în română și engleză, fără liniuțe lungi', () => {
    expect(Object.keys(fanstudio.en).sort()).toEqual(Object.keys(fanstudio.ro).sort())
    for (const v of [...Object.values(fanstudio.ro), ...Object.values(fanstudio.en)]) expect(v).not.toMatch(/[—–]/)
  })
  it('componentele studioului nu au liniuțe lungi', () => {
    const dir = join(process.cwd(), 'src/components/fanstudio')
    for (const f of readdirSync(dir, { recursive: true }) as string[]) if (/\.(tsx?|css)$/.test(f)) expect(readFileSync(join(dir, f), 'utf8'), f).not.toMatch(/[—–]/)
  })
})
