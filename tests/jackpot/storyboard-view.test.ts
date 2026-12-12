import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { StoryboardView } from '../../src/components/jackpot/montage/montage-clip'
import type { MontageData } from '../../src/domain/jackpot/types'
import { translator } from '../../src/lib/i18n'

const base: MontageData = {
  version: 1,
  template: 'reactie',
  seed: 7,
  segment: { start: 10, end: 32 },
  duration: 22,
  bpm: 120,
  pulse: true,
  cuts: 3,
  assets: 2,
  texts: ['Dă play'],
  lang: 'ro',
  brain: 'local',
  track: { source: 'upload', name: 'piesa.mp3', rights_declared: true },
  demo_material: false,
  file: { container: 'mp4', width: 720, height: 1280, fps: 30, bytes: 5_000_000, seconds: 22, via: 'webcodecs' },
  ai_label: 'conținut generat cu AI',
}
const storyboard = { shots: [{ s: 0, e: 2.1, a: 0 }, { s: 2.1, e: 6, a: 1 }], assets: [{ name: 'poza-mea.jpg', kind: 'image' as const }, { name: 'scurt.mp4', kind: 'video' as const }], cues: [{ s: 0.5, e: 2, text: 'Dă play' }] }

describe('planșa montajului pentru cel care nu are fișierul', () => {
  it('arată tăieturile cu momente și nume de fișiere, textele și o frază care spune unde se vede videoul, în ambele limbi', () => {
    for (const lang of ['ro', 'en'] as const) {
      const html = renderToStaticMarkup(createElement(StoryboardView, { m: { ...base, storyboard }, t: translator(lang) }))
      expect(html).toContain('data-testid="montage-clip-storyboard"')
      expect(html).toContain('poza-mea.jpg')
      expect(html).toContain('scurt.mp4')
      expect(html).toContain('0.0')
      expect(html).toContain('2.1')
      expect(html).toContain('Dă play')
      expect(html).toContain(lang === 'ro' ? 'dispozitivul celui care l-a făcut' : 'device of the person who made it')
      expect(html).not.toMatch(/<video|<img|data:|blob:/)
    }
  })
  it('un clip trimis înainte să existe planșa spune că are doar faptele și unde se vede videoul', () => {
    const html = renderToStaticMarkup(createElement(StoryboardView, { m: base, t: translator('en') }))
    expect(html).toContain('montage-clip-storyboard-none')
    expect(html).toContain('before the storyboard was kept')
  })
})
