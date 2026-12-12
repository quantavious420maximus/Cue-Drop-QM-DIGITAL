import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ShopFooter } from '../../src/components/shop/shop-chrome'
import { BANNER_TEXT } from '../../src/lib/brand'

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n)
    return statSync(p).isDirectory() ? sources(p) : /\.(tsx?|css)$/.test(n) ? [p] : []
  })
}

const SHOP_DIRS = ['src/app/(magazin)', 'src/components/shop', 'src/domain/recomandari']

describe('magazinul', () => {
  const html = renderToStaticMarkup(createElement(ShopFooter))

  it('subsolul are textul de furnizor și banda demo', () => {
    expect(html).toContain('Ticketing powered by Event Platform Systems')
    expect(html).toContain(BANNER_TEXT)
  })

  it('fără em sau en dash scrise de noi în pagini, componente și recomandări', () => {
    for (const dir of SHOP_DIRS) for (const f of sources(join(process.cwd(), dir))) expect(readFileSync(f, 'utf8'), f).not.toMatch(/[—–]/)
  })

  it('niciun câmp de card în magazin', () => {
    for (const dir of SHOP_DIRS.slice(0, 2)) {
      for (const f of sources(join(process.cwd(), dir))) expect(readFileSync(f, 'utf8'), f).not.toMatch(/cc-number|cc-csc|cc-exp|cvv|cvc|card-number/i)
    }
  })

  it('nu se leagă nimic de serverele lor și nu se copiază fontul', () => {
    for (const dir of SHOP_DIRS) {
      for (const f of sources(join(process.cwd(), dir))) {
        const text = readFileSync(f, 'utf8')
        expect(text, f).not.toMatch(/b-cdn\.net|beach-please\.ro|tickets\.beach-please/)
        expect(text, f).not.toMatch(/Helvetica Now/i)
      }
    }
  })
})
