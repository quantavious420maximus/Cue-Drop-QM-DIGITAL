import { createElement, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeAll, describe, expect, it } from 'vitest'
import { cutAt, drawMontageFrame, type Source } from '../../src/components/jackpot/montage/frame'
import { MontageClipView } from '../../src/components/jackpot/montage/montage-clip'
import { readPalette } from '../../src/components/jackpot/render'
import { analyse } from '../../src/domain/jackpot/audio'
import { synthDemoTrack } from '../../src/domain/jackpot/demo-track'
import { planMontage, type MontagePlan } from '../../src/domain/jackpot/montage-plan'
import { LangProvider } from '../../src/lib/i18n/client'
import { DICT } from '../../src/lib/i18n'
import type { ClipRow } from '../../src/domain/studio/views'

const SR = 11025
let plan: MontagePlan
const lines = ['Primul rând', 'Al doilea rând', 'Al treilea rând', 'Ultimul rând']
const overlay = { artist: 'Vlad Nistor', song: 'Valul de vară', mark: 'conținut generat automat · material de demo' }
const sources: Source[] = Array.from({ length: 3 }, () => ({ image: {} as CanvasImageSource, w: 720, h: 1280 }))

beforeAll(() => {
  const a = analyse(synthDemoTrack({ sampleRate: SR }), SR)
  const r = planMontage({ analysis: { duration: a.duration, bpm: a.bpm, beats: a.beats, energy: a.energy, frameRate: a.frameRate }, assets: [{ kind: 'image', seconds: 0 }, { kind: 'image', seconds: 0 }, { kind: 'image', seconds: 0 }], template: 'reactie', seed: 5, lines, labels: { before: 'Înainte', after: 'După' } })
  if (!r.ok) throw new Error('plan')
  plan = r.value
})

/** A canvas context that remembers what was drawn: enough to check the timing, the mark and the picture without a browser. */
function recorder() {
  const texts: string[] = []
  const images: number[] = []
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (_t, k: string) => {
      if (k === 'measureText') return (s: string) => ({ width: s.length * 20 })
      if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => ({ addColorStop: () => undefined })
      if (k === 'fillText' || k === 'strokeText') return (s: string) => void (k === 'fillText' && texts.push(s))
      if (k === 'drawImage') return (_i: unknown, ...a: number[]) => void images.push(a.length)
      return () => undefined
    },
    set: () => true,
  }) as unknown as CanvasRenderingContext2D
  return { ctx, texts, images }
}

describe('un cadru al montajului', () => {
  it('fiecare cadru poartă eticheta de conținut generat automat și numele artistului', () => {
    for (const t of [0, 3, 9.5, plan.duration - 0.01]) {
      const { ctx, texts } = recorder()
      drawMontageFrame(ctx, plan, sources, t, readPalette(), overlay)
      expect(texts).toContain(overlay.mark)
      expect(texts).toContain('Vlad Nistor')
      expect(texts).toContain('Valul de vară')
    }
  })

  it('desenează imaginea tăieturii în curs și numai pe aceea', () => {
    const { ctx, images } = recorder()
    drawMontageFrame(ctx, plan, sources, plan.cuts[2].start + 0.1, readPalette(), overlay)
    expect(images).toHaveLength(1)
    expect(cutAt(plan, plan.cuts[2].start + 0.1).index).toBe(2)
  })

  it('textul unui rând apare doar cât ține rândul, cuvânt cu cuvânt', () => {
    const cue = plan.texts[1]
    const inside = recorder()
    drawMontageFrame(inside.ctx, plan, sources, (cue.start + cue.end) / 2, readPalette(), overlay)
    expect(inside.texts.join(' ')).toContain(cue.text.split(' ')[0])
    const outside = recorder()
    const gap = plan.texts.find((t, i) => i > 0 && t.start - plan.texts[i - 1].end > 0.3)
    if (gap) {
      drawMontageFrame(outside.ctx, plan, sources, plan.texts[plan.texts.indexOf(gap) - 1].end + 0.05, readPalette(), overlay)
      for (const l of lines) expect(outside.texts.join(' ')).not.toContain(l.split(' ')[0] + ' ' + l.split(' ')[1])
    }
  })

  it('cutAt nu iese din plan, nici înainte de 0, nici după capăt', () => {
    expect(cutAt(plan, -3).index).toBe(0)
    expect(cutAt(plan, plan.duration + 5).index).toBe(plan.cuts.length - 1)
  })
})

describe('cardul unui clip de montaj', () => {
  const row = (status: ClipRow['status'], source: 'demo' | 'upload' = 'demo'): ClipRow =>
    ({
      id: 'clip-0007',
      artist_name: 'Vlad Nistor',
      track: 'Valul de vară',
      status,
      reject_reason: null,
      trail: { requested_by: 'Creator', requested_at: '2026-11-28T10:00:00Z', sent_at: null, decided_by: null, decided_at: null, decision_id: null, consent_id: 'acord-0001', consent_version: 'v1', scheduled_by: null },
      montage: { version: 1, template: 'reactie', seed: 7, segment: { start: 12, end: 34 }, duration: 22, bpm: 120, pulse: true, cuts: 30, assets: 6, texts: ['Dă play'], lang: 'ro', brain: 'local', track: { source, name: 'p.wav', rights_declared: source === 'upload' }, demo_material: source === 'demo', file: { container: 'mp4', width: 720, height: 1280, fps: 30, bytes: 7_000_000, seconds: 22, via: 'webcodecs' }, ai_label: 'conținut generat cu AI' },
    }) as unknown as ClipRow
  const html = (c: ClipRow, lang: 'ro' | 'en' = 'ro') => renderToStaticMarkup(createElement(LangProvider, { lang } as { lang: 'ro' | 'en'; children: ReactElement }, createElement(MontageClipView, { clip: c })))

  it('înainte de aprobare nu are buton de descărcare nici link, după aprobare le are', () => {
    for (const s of ['trimis', 'ciorna', 'respins'] as const) {
      const h = html(row(s))
      expect(h).toContain('montage-clip-locked')
      expect(h).not.toContain('montage-clip-link')
    }
    for (const s of ['aprobat', 'programat', 'publicat'] as const) {
      const h = html(row(s))
      expect(h).toContain('montage-clip-approved')
      expect(h).toContain('/consola/studio/jackpot/clip/clip-0007')
    }
  })

  it('spune limpede că fișierul nu e pe server, în ambele limbi, și poartă eticheta', () => {
    expect(html(row('aprobat'), 'ro')).toContain('dispozitivul celui care l-a făcut')
    expect(html(row('aprobat'), 'en')).toContain('device of the person who made it')
    expect(html(row('trimis'), 'ro')).toContain('Conținut generat automat')
    expect(html(row('trimis', 'upload'), 'en')).toContain('declaration')
  })
})

describe('textele din dicționar', () => {
  const keys = Object.keys(DICT.ro).filter((k) => k.startsWith('mt.'))
  it('fiecare cheie de montaj există în ambele limbi, fără linii lungi de pauză, cu semnele cerute', () => {
    expect(keys.length).toBeGreaterThan(100)
    for (const k of keys) {
      expect(DICT.en[k as keyof typeof DICT.en], k).toBeTruthy()
      expect(DICT.ro[k as keyof typeof DICT.ro], k).not.toMatch(/—/)
      expect(DICT.en[k as keyof typeof DICT.en], k).not.toMatch(/—/)
      // same slots in both languages
      const slots = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',')
      expect(slots(DICT.en[k as keyof typeof DICT.en]), k).toBe(slots(DICT.ro[k as keyof typeof DICT.ro]))
      // no cedilla forms of ș and ț in Romanian
      expect(DICT.ro[k as keyof typeof DICT.ro], k).not.toMatch(/[şţŞŢ]/)
    }
  })
})
