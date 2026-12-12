import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SentTile, SOUND_NOTE } from '../../src/components/jackpot/workbench'
import { drawFrame, layoutWords, MARK, POSTER_TIME, readPalette, SAFE, segmentAt, timeline, W } from '../../src/components/jackpot/render'
import { localVariants } from '../../src/domain/jackpot/local-generator'
import { STYLE_IDS, TONES, type Concept } from '../../src/domain/jackpot/types'
import { sendJackpotBatch } from '../../src/domain/jackpot/clips'
import { clipsFor } from '../../src/domain/studio/views'
import { newStore, readyModel, whoCreator, whoOwner, actOf } from '../studio/helpers'

const brief = { song: 'Valul de vară', mood: 'pop', theme: '', lang: 'ro' as const, tones: [...TONES], count: 6 }
const concepts: Concept[] = localVariants(brief, 'Vlad Nistor')

/** A canvas context that remembers what was drawn: enough to check the timing and the mark without a browser. */
function recorder() {
  const texts: string[] = []
  const calls: string[] = []
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (_t, k: string) => {
      if (k === 'measureText') return (s: string) => ({ width: s.length * 20 })
      if (k === 'createRadialGradient') return () => ({ addColorStop: () => undefined })
      if (k === 'fillText') return (s: string) => void texts.push(s)
      return (..._a: unknown[]) => void calls.push(k)
    },
    set: () => true,
  }) as unknown as CanvasRenderingContext2D
  return { ctx, texts, calls }
}

describe('cronologia și desenul clipului', () => {
  it('hook-ul ține primele două secunde, apoi fiecare secvență cât durează', () => {
    const c = concepts[0]
    const tl = timeline(c)
    expect(tl.segments[0]).toMatchObject({ kind: 'hook', start: 0, end: 2 })
    expect(tl.segments).toHaveLength(c.beats.length + 1)
    expect(tl.total).toBe(2 + c.beats.reduce((s, b) => s + b.seconds, 0))
    expect(tl.total).toBeGreaterThanOrEqual(9)
    expect(tl.total).toBeLessThanOrEqual(20)
    expect(segmentAt(tl, 0.5).kind).toBe('hook')
    expect(segmentAt(tl, 2.1)).toMatchObject({ kind: 'beat', index: 0 })
    expect(segmentAt(tl, 999).index).toBe(c.beats.length - 1)
    expect(POSTER_TIME).toBeLessThan(2)
  })
  it('fiecare stil desenează un cadru complet, cu semnul și cu bara cu artistul și piesa', () => {
    for (const style of STYLE_IDS)
      for (const t of [0.2, POSTER_TIME, 4, 11]) {
        const { ctx, texts } = recorder()
        drawFrame(ctx, concepts[1], style, { artist: 'Vlad Nistor', song: 'Valul de vară' }, readPalette(), t)
        expect(texts, `${style} ${t}`).toContain(MARK)
        expect(texts).toContain('Vlad Nistor')
        expect(texts).toContain('Valul de vară')
      }
  })
  it('textul de pe ecran vine din segmentul curent: hook la început, secvența apoi', () => {
    const c = concepts[2]
    const a = recorder()
    drawFrame(a.ctx, c, 'pulse', { artist: 'A', song: 'S' }, readPalette(), 0.9)
    const hookWords = c.hook.split(/\s+/)
    for (const w of hookWords) expect(a.texts).toContain(w)
    const b = recorder()
    drawFrame(b.ctx, c, 'pulse', { artist: 'A', song: 'S' }, readPalette(), 2.6)
    for (const w of c.beats[0].text.split(/\s+/)) expect(b.texts).toContain(w)
  })
  it('liniile se rup în zona sigură', () => {
    const { ctx } = recorder()
    const lines = layoutWords(ctx, 'unu doi trei patru cinci șase șapte opt nouă zece', SAFE.right - SAFE.left)
    expect(lines.length).toBeGreaterThan(1)
    for (const l of lines) expect(l[l.length - 1].x + l[l.length - 1].word.length * 20).toBeLessThanOrEqual(SAFE.right - SAFE.left)
    expect(SAFE.right).toBeLessThan(W)
  })
  it('culorile vin din tokenii design systemului, nu din cod', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/jackpot/render.ts'), 'utf8')
    expect(src).toContain('--ds-sky-500')
    expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
  })
})

describe('ecranele și codul', () => {
  it('un clip trimis arată starea, creierul, nota de editare și eticheta, și nota despre sunet apare o dată', () => {
    const s = newStore()
    const r = readyModel(s)
    const out = sendJackpotBatch(s, whoCreator(s), { model_id: r.model_id, brief: { song: 'Valul', mood: 'pop', theme: '', platform: 'tiktok', lang: 'ro', tones: ['pov'], count: 3 }, brain: 'claude', variants: localVariants({ ...brief, tones: ['pov'], song: 'Valul' }, actOf(s).name).slice(0, 2).map((c) => ({ concept: c, original: c, style_id: 'grid' })) }, r.ready_at)
    if (!out.ok) throw new Error(out.errors[0].message)
    const rows = clipsFor(s, whoOwner(s), r.ready_at).filter((c) => c.jackpot)
    const html = renderToStaticMarkup(createElement(SentTile, { clip: rows[0], exportable: false }))
    expect(html).toContain('Trimis la aprobare')
    expect(html).toContain('Claude')
    expect(html).toContain('Neschimbat de')
    expect(html).toContain('conținut generat cu AI')
    expect(html).toContain('<canvas')
    expect(html).not.toMatch(/—/)
    expect(SOUND_NOTE).toBe('Clipul iese fără sunet. Atașezi sunetul oficial al piesei din TikTok sau Instagram.')
  })
  it('codul Jackpot din domeniu nu face cereri și nu importă niciun SDK; ruta și clientul sunt singurele locuri', () => {
    const walk = (p: string): string[] => (statSync(p).isDirectory() ? readdirSync(p).flatMap((n) => walk(join(p, n))) : [p])
    for (const f of walk(join(process.cwd(), 'src/domain/jackpot'))) {
      const code = readFileSync(f, 'utf8')
      expect(code, f).not.toMatch(/\bfetch\s*\(|@anthropic-ai\/sdk|process\.env/)
    }
    const server = readFileSync(join(process.cwd(), 'src/lib/jackpot-server.ts'), 'utf8')
    expect(server).not.toMatch(/@anthropic-ai\/sdk|process\.env/)
    // the files that leave the browser: none; the export is a download and the only request is the generation brief
    const exp = readFileSync(join(process.cwd(), 'src/components/jackpot/export.ts'), 'utf8')
    expect(exp).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|sendBeacon|FormData/)
    expect(exp).toContain('captureStream')
    expect(exp).toContain('MediaRecorder')
    const bench = readFileSync(join(process.cwd(), 'src/components/jackpot/workbench.tsx'), 'utf8')
    expect(bench.match(/fetch\(/g)).toHaveLength(1)
    expect(bench).toContain("'/api/jackpot/generate'")
  })
})
