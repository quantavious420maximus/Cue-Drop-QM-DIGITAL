import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SignInCard } from '../../src/components/auth/sign-in-card'

const card = (props: { error?: boolean; back?: string } = {}) => renderToStaticMarkup(createElement(SignInCard, { error: false, back: '/consola', ...props }))

describe('pagina de parolă: formularul', () => {
  const html = card()
  it('trimite la aceeași rută, cu același câmp și același câmp ascuns', () => {
    const form = html.match(/<form [^>]*>/)?.[0] ?? ''
    expect(form).toContain('action="/parola/intra"')
    expect(form).toContain('method="post"')
    const field = html.match(/<input [^>]*name="parola"[^>]*\/>/)?.[0] ?? ''
    expect(field).toContain('type="password"')
    expect(field).toContain('required=""')
    expect(field).toContain('maxLength="200"')
    expect(field).toContain('autoComplete="current-password"')
    expect(html).toContain('<input type="hidden" name="inapoi" value="/consola"/>')
  })
  it('formularul nu e inert și nu cere nimic în plus', () => {
    expect(html).not.toContain('inert=""')
    for (const t of ['Acces demo', 'Bine ai venit.', 'Parolă', 'Intră']) expect(html).toContain(t)
    expect(html).not.toMatch(/type="email"|Apple|Google|Ține-mă|Ține minte/i)
  })
  it('eroarea apare doar când e cazul, cu textul de până acum', () => {
    expect(card({ error: true })).toMatch(/<p id="parola-eroare" role="alert"[^>]*>Parola nu este cea bună\.<\/p>/)
    expect(html).not.toContain('role="alert"')
  })
  it('fără linii lungi', () => {
    for (const f of ['src/components/auth/sign-in-card.tsx', 'src/app/parola/page.tsx']) expect(readFileSync(f, 'utf8'), f).not.toMatch(/[—–]/)
  })
})
