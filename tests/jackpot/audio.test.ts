import { describe, expect, it } from 'vitest'
import { analyse, beatGrid, cutSegment, envelopes, estimateTempo, loudestSection, loudestSections, toMono } from '../../src/domain/jackpot/audio'
import { DEMO_BPM, rng, synthDemoTrack } from '../../src/domain/jackpot/demo-track'

const SR = 11025
const peak = (a: Float32Array): number => a.reduce((p, v) => Math.max(p, Math.abs(v)), 0)

/** A click every beat: a short decaying burst, `offset` seconds in; a quiet noise floor under it. */
function clickTrack(bpm: number, seconds: number, offset = 0, sr = SR): Float32Array {
  const n = Math.round(seconds * sr)
  const out = new Float32Array(n)
  const noise = rng(3)
  for (let i = 0; i < n; i++) out[i] = (noise() * 2 - 1) * 0.01
  const step = 60 / bpm
  for (let t = offset; t < seconds; t += step) {
    const a = Math.round(t * sr)
    for (let i = 0; i < 0.03 * sr && a + i < n; i++) out[a + i] += 0.9 * Math.sin((2 * Math.PI * 1000 * i) / sr) * Math.exp(-i / (0.006 * sr))
  }
  return out
}

describe('analiza ritmului', () => {
  for (const bpm of [90, 100, 120, 128, 140, 150]) {
    it(`un click la ${bpm} BPM iese cu ${bpm} BPM, cu o toleranță de 1,5`, () => {
      const { onset } = envelopes(clickTrack(bpm, 24), SR)
      const t = estimateTempo(onset)
      expect(Math.abs(t.bpm - bpm)).toBeLessThanOrEqual(1.5)
      expect(t.confidence).toBeGreaterThan(0.3)
    })
  }

  it('bătăile cad pe click-uri, la cel mult 30 ms', () => {
    const offset = 0.37
    const a = analyse(clickTrack(120, 20, offset), SR)
    expect(a.beats.length).toBeGreaterThan(30)
    const clicks = Array.from({ length: 38 }, (_, i) => offset + i * 0.5)
    for (const b of a.beats.slice(0, 30)) expect(Math.min(...clicks.map((c) => Math.abs(c - b)))).toBeLessThan(0.03)
  })

  it('o piesă de două canale se face una', () => {
    const l = clickTrack(110, 12)
    const m = toMono([l, l.map((x) => -x)])
    expect(peak(m)).toBeLessThan(1e-6)
    expect(toMono([l])).toBe(l)
  })

  it('tăcerea nu are tempo și nu strică nimic', () => {
    const a = analyse(new Float32Array(SR * 10), SR)
    expect(a.bpm).toBe(0)
    expect(a.beats).toEqual([])
    expect(Number.isFinite(a.confidence)).toBe(true)
  })

  it('un semnal prea scurt nu are tempo', () => {
    expect(estimateTempo(new Float32Array(100)).bpm).toBe(0)
  })

  it('grila nu trece de capătul piesei', () => {
    const { onset } = envelopes(clickTrack(100, 15), SR)
    const g = beatGrid(onset, 100, 15)
    expect(g.beats.at(-1)!).toBeLessThan(15)
    expect(g.beats[1] - g.beats[0]).toBeCloseTo(0.6, 2)
  })
})

describe('cea mai energică secțiune', () => {
  /** 30 s: quiet, then a loud middle (10 to 20 s), then quiet. */
  function loudMiddle(): Float32Array {
    const out = clickTrack(120, 30)
    for (let i = 0; i < out.length; i++) {
      const t = i / SR
      out[i] *= t >= 10 && t < 20 ? 1 : 0.15
      out[i] += (t >= 10 && t < 20 ? 0.3 : 0.02) * Math.sin(2 * Math.PI * 220 * t)
    }
    return out
  }

  it('o secțiune mai tare la mijloc se întoarce ca atare', () => {
    const a = analyse(loudMiddle(), SR)
    const s = loudestSection(a.energy, a.duration, 8, a.beats)
    expect(s.start).toBeGreaterThanOrEqual(9.5)
    expect(s.end).toBeLessThanOrEqual(20.5)
    expect(s.energy).toBeGreaterThan(0.8)
  })

  it('secțiunea începe pe o bătaie', () => {
    const a = analyse(loudMiddle(), SR)
    const s = loudestSection(a.energy, a.duration, 8, a.beats)
    expect(Math.min(...a.beats.map((b) => Math.abs(b - s.start)))).toBeLessThan(1e-3)
  })

  it('următoarele secțiuni nu se suprapun cu cele dinainte și sunt mai puțin tari', () => {
    const a = analyse(loudMiddle(), SR)
    const all = loudestSections(a.energy, a.duration, 8, 3, a.beats)
    expect(all).toHaveLength(3)
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(all[i].end <= all[j].start + 1e-6 || all[j].end <= all[i].start + 1e-6).toBe(true)
    expect(all[0].energy).toBeGreaterThanOrEqual(all[1].energy)
    expect(all[1].energy).toBeGreaterThanOrEqual(all[2].energy)
  })

  it('o piesă mai scurtă decât fereastra dă toată piesa', () => {
    const a = analyse(clickTrack(120, 5), SR)
    const s = loudestSection(a.energy, a.duration, 8, a.beats)
    expect(s.start).toBe(0)
    expect(s.end).toBeCloseTo(5, 1)
  })
})

describe('sunetul de demo', () => {
  const track = synthDemoTrack({ sampleRate: SR })
  it('e același la fiecare apel și nu depășește plafonul', () => {
    const again = synthDemoTrack({ sampleRate: SR })
    expect(again.length).toBe(track.length)
    expect(again.every((v, i) => v === track[i])).toBe(true)
    expect(peak(track)).toBeLessThanOrEqual(0.9)
    expect(track.length / SR).toBeCloseTo(34, 0)
  })

  it('analiza îi găsește tempoul și refrenul', () => {
    const a = analyse(track, SR)
    expect(Math.abs(a.bpm - DEMO_BPM)).toBeLessThanOrEqual(1.5)
    const s = loudestSection(a.energy, a.duration, 16, a.beats)
    // the chorus is bars 9 to 16: 16 s to 32 s of the track
    expect(s.start).toBeGreaterThanOrEqual(15)
    expect(s.end).toBeLessThanOrEqual(33)
  })
})

describe('segmentul de sunet al unui clip', () => {
  const src = Float32Array.from({ length: SR * 10 }, () => 0.5)
  it('are exact durata cerută, fade la capete și două canale dintr-un sunet mono', () => {
    const [l, r] = cutSegment([src], SR, 2, 4)
    expect(l.length).toBe(SR * 4)
    expect(r.length).toBe(SR * 4)
    expect(l[0]).toBeLessThan(0.05)
    expect(l[SR * 2]).toBeCloseTo(0.5, 5)
    expect(l.at(-1)!).toBeLessThan(0.01)
    expect(Array.from(l.slice(0, 1000))).toEqual(Array.from(r.slice(0, 1000)))
  })
  it('ce depășește piesa e liniște', () => {
    const [l] = cutSegment([src], SR, 8, 4)
    expect(l[SR * 3]).toBe(0)
    expect(l[Math.round(SR * 0.5)]).toBeCloseTo(0.5, 5)
  })
})
