import { createElement, type ComponentProps } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MontageEngine } from '../../src/components/fanstudio/engines/montage-engine'
import { engineState } from '../../src/domain/fanstudio/engine-state'
import { TEMPLATES } from '../../src/domain/fanstudio/templates'
import { LangProvider } from '../../src/lib/i18n/client'

const html = (props: Partial<ComponentProps<typeof MontageEngine>> = {}) =>
  renderToStaticMarkup(createElement(LangProvider, { lang: 'ro' } as ComponentProps<typeof LangProvider>, createElement(MontageEngine, { template: TEMPLATES['montaj-ritm'], materials: [], quotaLeft: 5, onStart: async () => true, onRendered: () => {}, ...props })))

describe('starea motorului', () => {
  it('fără WebCodecs și fără MediaRecorder: browserul nu poate face clipul', () => {
    expect(engineState({ path: 'none' }, 5)).toBe('unsupported')
    expect(engineState(null, 5)).toBe('checking')
    expect(engineState({ path: 'webcodecs' }, 0)).toBe('quota')
    expect(engineState({ path: 'mediarecorder' }, 3)).toBe('ready')
  })
})

describe('montajul ca șablon', () => {
  it('nu cere modelul unui artist', () => {
    const h = html()
    expect(h).not.toMatch(/name="model"|data-testid="fs-model"/)
    expect(h).toContain('data-testid="fs-render"')
  })
  it('fără clipuri rămase azi, butonul e oprit și spune de ce', () => {
    const h = html({ quotaLeft: 0 })
    expect(h).toMatch(/data-testid="fs-render"[^>]*disabled/)
    expect(h).toContain('Ai folosit toate clipurile de azi')
  })
  it('clipul de campanie pornește de la materialele oficiale', () => {
    const h = html({ template: TEMPLATES['clip-campanie'], materials: [{ id: 'm1', title: 'Momentul de pe scena principală', url: 'https://example.test/x' }] })
    expect(h).toContain('Momentul de pe scena principală')
  })
})
