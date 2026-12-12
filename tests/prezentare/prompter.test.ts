import { createElement, type ComponentProps } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LoopBar, Prompter } from '../../src/components/prezentare/prompter'
import { LangProvider } from '../../src/lib/i18n/client'

const html = (el: ReturnType<typeof createElement>) => renderToStaticMarkup(createElement(LangProvider, { lang: 'ro' } as ComponentProps<typeof LangProvider>, el))

describe('prompterul de pe telefon', () => {
  it('arată frazele pasului mare, prima de spus evidențiată', () => {
    const h = html(createElement(Prompter, { stepId: 'fraza', lines: ['Așa că ne-am pus o singură întrebare.', 'Poate un singur om să conducă o seară ca asta de pe telefon?'] }))
    expect(h.match(/data-testid="prompter-line"/g)).toHaveLength(2)
    expect(h).toMatch(/data-testid="prompter-line"[^>]*data-current="true"[^>]*>Așa că ne-am pus/)
  })
  it('bara buclei are cele patru momente, cel curent marcat', () => {
    const h = html(createElement(LoopBar, { stepId: 'poarta' }))
    for (const label of ['Miza', 'Întrebarea', 'Falsa pistă', 'Reagățarea']) expect(h).toContain(label)
    expect(h).toMatch(/data-beat="intrebarea"[^>]*aria-current="step"/)
  })
  it('înainte de start, bara nu marchează nimic', () => {
    expect(html(createElement(LoopBar, { stepId: null }))).not.toContain('aria-current')
  })
})
