import { createElement, type ComponentProps } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { StageLoopView } from '../../src/components/prezentare/stage-loop'
import { LangProvider } from '../../src/lib/i18n/client'

const html = (props: ComponentProps<typeof StageLoopView>) => renderToStaticMarkup(createElement(LangProvider, { lang: 'ro' } as ComponentProps<typeof LangProvider>, createElement(StageLoopView, props)))

describe('bucla pe ecranul de scenă', () => {
  it('bara de jos are cele patru momente, cel curent marcat', () => {
    const h = html({ stepId: 'tranzitia', announce: false })
    expect(h).toContain('data-testid="stage-loop"')
    expect(h).toMatch(/data-beat="falsa-pista"[^>]*aria-current="step"/)
    expect(h).not.toContain('data-testid="stage-loop-title"')
  })
  it('la un moment nou apare titlul lui, mare', () => {
    const h = html({ stepId: 'tranzitia', announce: true })
    expect(h).toContain('data-testid="stage-loop-title"')
    expect(h).toContain('Falsa pistă')
    expect(h).toContain('3 / 4')
  })
  it('pe Event Control rămâne doar titlul, fără bară', () => {
    const h = html({ stepId: 'tranzitia', announce: true, bar: false })
    expect(h).toContain('data-testid="stage-loop-title"')
    expect(h).not.toContain('data-testid="prompter-loop"')
  })
  it('înainte de start nu se desenează nimic', () => {
    expect(html({ stepId: null, announce: false })).toBe('')
  })
})
