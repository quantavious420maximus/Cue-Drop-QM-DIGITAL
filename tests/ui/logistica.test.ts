import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { NoticeCards } from '../../src/components/logistica/notices'

const noop = () => {}

describe('anunțurile din „Biletul meu”', () => {
  it('arată textul și „Am înțeles” pentru fiecare anunț necitit', () => {
    const html = renderToStaticMarkup(createElement(NoticeCards, { notices: [{ id: 'n1', text: 'Programul s-a schimbat: „Trupa Nisipul Cântă” nu mai începe pe 8 iulie, 21:30, ci pe 8 iulie, 22:00.' }, { id: 'n2', text: 'Alt anunț.' }], action: noop }))
    expect(html).toContain('nu mai începe pe 8 iulie, 21:30, ci pe 8 iulie, 22:00')
    expect((html.match(/Am înțeles/g) ?? []).length).toBe(2)
    expect(html).toContain('value="n1"')
  })

  it('fără anunțuri nu afișează nimic', () => {
    expect(renderToStaticMarkup(createElement(NoticeCards, { notices: [], action: noop }))).toBe('')
  })
})

describe('textele ecranelor Logistică', () => {
  it('nu conțin linii de pauză lungi sau mijlocii', () => {
    for (const file of ['src/app/consola/logistica/page.tsx', 'src/app/consola/logistica/forms.tsx', 'src/components/logistica/notices.tsx', 'src/domain/logistica/move.ts', 'src/domain/logistica/impact-text.ts']) {
      expect(readFileSync(file, 'utf8'), file).not.toMatch(/[—–]/)
    }
  })
})

describe('textele ecranului Lansare', () => {
  it('nu conțin linii de pauză lungi sau mijlocii', () => {
    for (const file of ['src/app/consola/lansare/page.tsx', 'src/app/consola/lansare/forms.tsx', 'src/app/consola/lansare/actions.ts', 'src/domain/lansare/prepare.ts', 'src/domain/lansare/readiness.ts', 'src/domain/lansare/parse.ts', 'src/domain/lansare/publish.ts', 'seed/lansare/regulament.txt', 'seed/lansare/bilete.txt', 'seed/lansare/produse.txt', 'seed/docs/contract-furnizor-sunet.txt']) {
      expect(readFileSync(file, 'utf8'), file).not.toMatch(/[—–]/)
    }
  })
})
