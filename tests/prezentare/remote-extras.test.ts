import { createElement, type ComponentProps } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MapPad, VoiceToQm } from '../../src/components/prezentare/remote-extras'
import { LangProvider } from '../../src/lib/i18n/client'

const html = (el: ReturnType<typeof createElement>) => renderToStaticMarkup(createElement(LangProvider, { lang: 'ro' } as ComponentProps<typeof LangProvider>, el))

describe('telecomanda: harta 3D și vocea către QM', () => {
  it('harta are cele nouă comenzi, cu nume în cuvinte', () => {
    const h = html(createElement(MapPad, { onCommand: () => {}, disabled: false }))
    expect(h.match(/data-testid="remote-map-/g)).toHaveLength(9)
    for (const label of ['Vedere de ansamblu', 'Apropie', 'Depărtează', 'Tur cinematic', 'Oprește turul', 'Urmărește oamenii trimiși', 'Zboară la poarta de nord-vest', 'Zboară la barul 6', 'Zboară la scena mare']) expect(h).toContain(label)
  })
  it('butonul de voce e oprit până află dacă browserul poate asculta, și nu trimite nimic singur', () => {
    const h = html(createElement(VoiceToQm, { onSend: () => {} }))
    expect(h).toMatch(/data-testid="remote-voice-hold"|disabled/)
    expect(h).toContain('Ține apăsat și vorbește')
    expect(h).not.toContain('data-testid="remote-voice-send"')
  })
})
