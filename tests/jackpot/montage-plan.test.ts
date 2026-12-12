import { beforeAll, describe, expect, it } from 'vitest'
import { analyse, type Analysis } from '../../src/domain/jackpot/audio'
import { synthDemoTrack } from '../../src/domain/jackpot/demo-track'
import { TEMPLATE_IDS, TEMPLATES } from '../../src/domain/jackpot/montage-templates'
import { beatsFor, CLIP_MAX, CLIP_MIN, planMontage, planSignature, planVariants, type AssetRef, type MontagePlan } from '../../src/domain/jackpot/montage-plan'

const SR = 11025
const images: AssetRef[] = Array.from({ length: 5 }, () => ({ kind: 'image' as const, seconds: 0 }))
const labels = { before: 'Înainte', after: 'După' }
const lines = ['Dă play', 'Pe repeat toată ziua', 'Trimite-l mai departe', 'Încă o dată']
let analysis: Analysis

beforeAll(() => {
  analysis = analyse(synthDemoTrack({ sampleRate: SR }), SR)
})

const input = (template: (typeof TEMPLATE_IDS)[number], seed: number, extra: Partial<Parameters<typeof planMontage>[0]> = {}) => ({ analysis, assets: images, template, seed, lines, labels, ...extra })
const plan = (template: (typeof TEMPLATE_IDS)[number], seed: number, extra = {}): MontagePlan => {
  const r = planMontage(input(template, seed, extra))
  if (!r.ok) throw new Error(r.errors[0].message)
  return r.value
}
const beatNear = (t: number): number => Math.min(...analysis.beats.map((b) => Math.abs(b - t)))

describe('planul montajului', () => {
  for (const id of TEMPLATE_IDS) {
    describe(id, () => {
      it('durează între 15 și 30 de secunde, un număr întreg de bătăi', () => {
        const p = plan(id, 11)
        expect(p.duration).toBeGreaterThanOrEqual(CLIP_MIN)
        expect(p.duration).toBeLessThanOrEqual(CLIP_MAX)
        expect(p.audio.end - p.audio.start).toBeCloseTo(p.duration, 2)
        expect(p.bpm).toBeGreaterThan(110)
      })

      it('fiecare tăietură cade pe o bătaie a piesei, la cel mult 5 ms', () => {
        const p = plan(id, 11)
        for (const c of p.cuts) expect(beatNear(p.audio.start + c.start)).toBeLessThan(0.005)
        expect(beatNear(p.audio.start + p.duration)).toBeLessThan(0.005)
      })

      it('tăieturile se leagă una de alta, de la 0 până la capăt', () => {
        const p = plan(id, 5)
        expect(p.cuts[0].start).toBe(0)
        p.cuts.forEach((c, i) => {
          expect(c.end).toBeGreaterThan(c.start)
          if (i > 0) expect(c.start).toBe(p.cuts[i - 1].end)
        })
        expect(p.cuts.at(-1)!.end).toBe(p.duration)
      })

      it('aceeași imagine nu apare de două ori la rând', () => {
        for (const seed of [1, 2, 3, 99, 4242]) {
          const p = plan(id, seed)
          p.cuts.forEach((c, i) => {
            if (i > 0) expect(c.asset).not.toBe(p.cuts[i - 1].asset)
          })
        }
      })

      it('e reproductibil: aceeași intrare, același plan', () => {
        expect(plan(id, 77)).toEqual(plan(id, 77))
      })

      it('altă sămânță, altă ordine', () => {
        const sigs = new Set([1, 2, 3, 4, 5, 6].map((s) => planSignature(plan(id, s))))
        expect(sigs.size).toBeGreaterThanOrEqual(4)
      })
    })
  }

  it('din faptele păstrate de un clip (șablon, sămânță, început de secțiune, durată, texte) planul iese la fel', () => {
    for (const id of TEMPLATE_IDS) {
      const first = plan(id, 31, { sectionRank: 1 })
      const again = plan(id, 31, { sectionStart: first.audio.start, targetSeconds: first.duration })
      expect(again).toEqual(first)
    }
  })

  it('textele păstrate de un clip (cu prea multe rânduri la început) refac același plan', () => {
    const many = Array.from({ length: 30 }, (_, i) => `rând ${i + 1}`)
    for (const id of TEMPLATE_IDS) {
      const first = plan(id, 8, { lines: many })
      const kept = first.texts.filter((t) => t.role !== 'label').map((t) => t.text)
      expect(plan(id, 8, { lines: kept })).toEqual(first)
    }
  })

  it('textul se potrivește în clip, începe pe o bătaie și nu se suprapune', () => {
    for (const id of TEMPLATE_IDS) {
      const p = plan(id, 8)
      const lineCues = p.texts.filter((t) => t.role !== 'label')
      expect(lineCues.length).toBeGreaterThan(0)
      lineCues.forEach((t, i) => {
        expect(t.start).toBeGreaterThanOrEqual(0)
        expect(t.end).toBeLessThanOrEqual(p.duration + 1e-6)
        expect(t.end).toBeGreaterThan(t.start)
        expect(beatNear(p.audio.start + t.start)).toBeLessThan(0.005)
        if (i > 0) expect(t.start).toBeGreaterThanOrEqual(lineCues[i - 1].end - 1e-6)
      })
      expect(lineCues.every((t) => lines.includes(t.text))).toBe(true)
    }
  })

  it('primul rând al șabloanelor cu titlu e titlul; „înainte / după” are cele două etichete', () => {
    expect(plan('reactie', 1).texts[0].role).toBe('hook')
    expect(plan('inainte-dupa', 1).texts.filter((t) => t.role === 'label').map((t) => t.text)).toEqual(['Înainte', 'După'])
    expect(plan('reactie', 1).texts.some((t) => t.role === 'label')).toBe(false)
  })

  it('în „înainte / după” prima parte e alb-negru și a doua în culori', () => {
    const p = plan('inainte-dupa', 3)
    expect(p.cuts[0].grade).toBe(TEMPLATES['inainte-dupa'].grades[0])
    expect(p.cuts.at(-1)!.grade).toBe(TEMPLATES['inainte-dupa'].grades[1])
    const label = p.texts.filter((t) => t.role === 'label')
    expect(label[0].end).toBe(label[1].start)
    expect(p.cuts.find((c) => c.start === label[1].start)?.grade).toBe('warm')
  })

  it('fără text, planul nu are rânduri; cu prea multe rânduri păstrează cât încape', () => {
    expect(plan('reactie', 1, { lines: [] }).texts).toEqual([])
    const many = Array.from({ length: 40 }, (_, i) => `rând ${i + 1}`)
    const p = plan('versul-zilei', 1, { lines: many })
    expect(p.texts.length).toBeLessThan(40)
    expect(p.texts[0].text).toBe('rând 1')
    expect(p.texts.at(-1)!.text).toBe('rând 40')
  })

  it('o singură imagine merge (alte mișcări, aceeași poză); un video primește un punct de intrare', () => {
    const one = plan('reactie', 4, { assets: [{ kind: 'image', seconds: 0 }] })
    expect(new Set(one.cuts.map((c) => c.asset))).toEqual(new Set([0]))
    const video = plan('reactie', 4, { assets: [{ kind: 'video', seconds: 12 }, { kind: 'image', seconds: 0 }] })
    for (const c of video.cuts) {
      if (c.asset === 0) expect(c.inPoint + (c.end - c.start)).toBeLessThanOrEqual(12 + 1e-6)
      else expect(c.inPoint).toBe(0)
    }
  })

  it('refuză ce nu se poate: fără imagini, sămânță greșită, piesă prea scurtă', () => {
    expect(planMontage(input('reactie', 1, { assets: [] }))).toMatchObject({ ok: false })
    expect(planMontage(input('reactie', -1))).toMatchObject({ ok: false })
    expect(planMontage(input('reactie', 1.5))).toMatchObject({ ok: false })
    const short = analyse(synthDemoTrack({ sampleRate: SR, bars: 5 }), SR)
    const r = planMontage({ ...input('reactie', 1), analysis: short })
    expect(r).toMatchObject({ ok: false })
    if (!r.ok) expect(r.errors[0].code).toBe('TRACK_TOO_SHORT')
  })

  it('o piesă fără puls primește tăieturi pe o grilă egală și planul o spune', () => {
    const flat = { ...analysis, bpm: 0, beats: [] }
    const p = plan('reactie', 2, { analysis: flat })
    expect(p.pulse).toBe(false)
    expect(p.duration).toBeGreaterThanOrEqual(CLIP_MIN)
  })

  it('beatsFor ține clipul între 15 și 30 de secunde la orice tempo', () => {
    for (const bpm of [70, 90, 100, 120, 140, 174, 180]) {
      const n = beatsFor(bpm, 22, 200)!
      expect((n * 60) / bpm).toBeGreaterThanOrEqual(CLIP_MIN)
      expect((n * 60) / bpm).toBeLessThanOrEqual(CLIP_MAX)
    }
    expect(beatsFor(120, 22, 10)).toBeNull()
  })
})

describe('variantele', () => {
  it('din aceeași piesă ies clipuri diferite, reproductibile', () => {
    const base = { analysis, assets: images, lines, labels }
    const a = planVariants(base, 2026, 4)
    const b = planVariants(base, 2026, 4)
    expect(a).toEqual(b)
    if (!a.ok) throw new Error('nu s-au făcut')
    expect(a.value).toHaveLength(4)
    expect(new Set(a.value.map(planSignature)).size).toBe(4)
    expect(new Set(a.value.map((p) => p.template)).size).toBe(3)
    expect(new Set(a.value.map((p) => p.seed)).size).toBe(4)
    expect(new Set(a.value.map((p) => p.audio.start)).size).toBeGreaterThanOrEqual(2)
    const c = planVariants(base, 2027, 4)
    expect(c).not.toEqual(a)
  })

  it('o eroare a unui plan oprește lotul', () => {
    expect(planVariants({ analysis, assets: [], lines, labels }, 1, 3)).toMatchObject({ ok: false })
  })
})
