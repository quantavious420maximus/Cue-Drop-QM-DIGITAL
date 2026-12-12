import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BANNER_TEXT } from '../../src/lib/brand'
import { NOTICE_COLOURS, noticeHtml } from '../../src/lib/notice-page'

const tokens = readFileSync('src/styles/tokens.css', 'utf8')

describe('pagina de răspuns fără React (cod vechi, prea multe încercări)', () => {
  it('poartă culorile din tokens.css, nu altele', () => {
    for (const [name, hex] of Object.entries(NOTICE_COLOURS)) expect(tokens.toLowerCase(), name).toContain(hex)
  })
  it('are titlul, textul și banda demo, și nu se indexează', () => {
    const html = noticeHtml('Codul nu mai e valabil', 'Cere un cod nou.')
    expect(html).toContain('<h1>Codul nu mai e valabil</h1>')
    expect(html).toContain('Cere un cod nou.')
    expect(html).toContain(BANNER_TEXT)
    expect(html).toContain('name="robots" content="noindex"')
    expect(html).not.toMatch(/[—–]/)
  })
})
