import { hashText } from '../../domain/studio/engine'
import { HOOK_SECONDS, type Concept, type StyleId } from '../../domain/jackpot/types'

/**
 * The canvas renderer of a Jackpot clip: one pure function of the time, `drawFrame`. The clip is 1080x1920 logical pixels; the caller scales the
 * context. Kinetic type timed to the beats, five abstract backgrounds in the colours of the design tokens, the artist and the song as a lower third,
 * the safe areas of TikTok and Reels, and a permanent mark. No photo, no face, no sound.
 */
export const W = 1080
export const H = 1920
/** What the apps cover: the right rail, the bottom caption area, the top bar. Text stays inside the rest. */
export const SAFE = { left: 64, right: W - 150, top: 250, bottom: H - 560 }
export const MARK = 'conținut generat cu AI · machetă de demo'

export interface Palette {
  ink: string
  paper: string
  canvas: string
  brand: string
  deep: string
  tint: string
  scarlet: string
  ok: string
  warn: string
  font: string
}

const TOKENS: Record<keyof Palette, string> = {
  ink: '--ds-slate-950',
  paper: '--ds-slate-0',
  canvas: '--ds-slate-25',
  brand: '--ds-sky-500',
  deep: '--ds-sky-800',
  tint: '--ds-sky-100',
  scarlet: '--ds-scarlet-500',
  ok: '--ds-ok',
  warn: '--ds-warn',
  font: '--ds-font-display',
}

/** The colours of the clip are the tokens of the design system, read from the page; with no page (a test) plain names stand in. */
export function readPalette(el?: Element | null): Palette {
  const fallback: Palette = { ink: 'black', paper: 'white', canvas: 'white', brand: 'blue', deep: 'navy', tint: 'lightblue', scarlet: 'red', ok: 'green', warn: 'orange', font: 'sans-serif' }
  if (typeof document === 'undefined') return fallback
  const style = getComputedStyle(el ?? document.documentElement)
  const out = { ...fallback }
  for (const k of Object.keys(TOKENS) as (keyof Palette)[]) out[k] = style.getPropertyValue(TOKENS[k]).trim() || fallback[k]
  return out
}

export interface Segment {
  kind: 'hook' | 'beat'
  start: number
  end: number
  text: string
  index: number
}

/** The hook owns the first two seconds, then each beat for its own duration. */
export function timeline(c: Pick<Concept, 'hook' | 'beats'>): { segments: Segment[]; total: number } {
  const segments: Segment[] = [{ kind: 'hook', start: 0, end: HOOK_SECONDS, text: c.hook, index: -1 }]
  let at = HOOK_SECONDS
  c.beats.forEach((b, index) => {
    segments.push({ kind: 'beat', start: at, end: at + b.seconds, text: b.text, index })
    at += b.seconds
  })
  return { segments, total: at }
}

export const segmentAt = (tl: ReturnType<typeof timeline>, t: number): Segment => tl.segments.find((s) => t >= s.start && t < s.end) ?? tl.segments[tl.segments.length - 1]

/** The moment the still image of a clip shows: the hook, in full. */
export const POSTER_TIME = 1.3

export const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v))
export const easeOut = (x: number): number => 1 - Math.pow(1 - clamp(x), 3)

/** The words of a text laid out in lines no wider than `max`, each word with its x offset from the start of its line. */
export function layoutWords(ctx: CanvasRenderingContext2D, text: string, max: number): { word: string; x: number; line: number }[][] {
  const words = text.split(/\s+/).filter(Boolean)
  const space = ctx.measureText(' ').width
  const lines: { word: string; x: number; width: number }[][] = [[]]
  let x = 0
  for (const word of words) {
    const w = ctx.measureText(word).width
    const line = lines[lines.length - 1]
    if (line.length > 0 && x + w > max) {
      lines.push([])
      x = 0
    }
    lines[lines.length - 1].push({ word, x, width: w })
    x += w + space
  }
  return lines.map((l, i) => l.map((w) => ({ word: w.word, x: w.x, line: i })))
}

function background(ctx: CanvasRenderingContext2D, style: StyleId, p: Palette, t: number, seed: number, beat: number): void {
  const flash = Math.max(0, 1 - (t % 1) * 2.2) // a soft pulse on every second
  ctx.save()
  switch (style) {
    case 'pulse': {
      ctx.fillStyle = p.ink
      ctx.fillRect(0, 0, W, H)
      const g = ctx.createRadialGradient(W / 2, 900, 60, W / 2, 900, 1100)
      g.addColorStop(0, p.deep)
      g.addColorStop(1, p.ink)
      ctx.fillStyle = g
      ctx.fillRect(0, 0, W, H)
      ctx.lineWidth = 10
      for (let i = 0; i < 6; i++) {
        const k = (t * 0.35 + i / 6) % 1
        ctx.globalAlpha = (1 - k) * 0.8
        ctx.strokeStyle = i % 2 === 0 ? p.brand : p.tint
        ctx.beginPath()
        ctx.arc(W / 2, 900, 80 + k * 1000, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.globalAlpha = 0.18 + flash * 0.2
      ctx.fillStyle = p.brand
      ctx.beginPath()
      ctx.arc(W / 2, 900, 220 + flash * 40, 0, Math.PI * 2)
      ctx.fill()
      break
    }
    case 'strips': {
      ctx.fillStyle = p.ink
      ctx.fillRect(0, 0, W, H)
      for (let i = 0; i < 11; i++) {
        const y = -40 + i * 190
        const dx = Math.sin(t * 0.9 + i * 0.7 + seed) * 220
        ctx.globalAlpha = 0.9
        ctx.fillStyle = i % 3 === 0 ? p.scarlet : i % 3 === 1 ? p.brand : p.deep
        ctx.save()
        ctx.translate(W / 2 + dx, y + 70)
        ctx.rotate(-0.12)
        ctx.fillRect(-W, -60, W * 2, 120 + (i % 2) * 40)
        ctx.restore()
      }
      ctx.globalAlpha = 0.55
      ctx.fillStyle = p.ink
      ctx.fillRect(0, 0, W, H)
      break
    }
    case 'grid': {
      ctx.fillStyle = p.deep
      ctx.fillRect(0, 0, W, H)
      for (let gy = 0; gy < 20; gy++)
        for (let gx = 0; gx < 12; gx++) {
          const wave = Math.sin(t * 2.4 + gx * 0.55 + gy * 0.38 + seed)
          ctx.globalAlpha = 0.25 + 0.55 * ((wave + 1) / 2)
          ctx.fillStyle = (gx + gy) % 5 === 0 ? p.ok : p.tint
          ctx.beginPath()
          ctx.arc(45 + gx * 90, 70 + gy * 95, 8 + 15 * ((wave + 1) / 2), 0, Math.PI * 2)
          ctx.fill()
        }
      break
    }
    case 'orbit': {
      ctx.fillStyle = p.ink
      ctx.fillRect(0, 0, W, H)
      const cx = W / 2
      const cy = 900
      for (let ring = 0; ring < 3; ring++) {
        const rx = 260 + ring * 190
        const ry = rx * 0.55
        ctx.globalAlpha = 0.25
        ctx.lineWidth = 4
        ctx.strokeStyle = p.tint
        ctx.beginPath()
        ctx.ellipse(cx, cy, rx, ry, 0.3 * (ring - 1), 0, Math.PI * 2)
        ctx.stroke()
        for (let d = 0; d < 3; d++) {
          const a = t * (0.5 + ring * 0.18) * (ring % 2 === 0 ? 1 : -1) + (d * Math.PI * 2) / 3 + seed
          const x = cx + Math.cos(a) * rx
          const y = cy + Math.sin(a) * ry
          ctx.globalAlpha = 0.9
          ctx.fillStyle = ring === 0 ? p.warn : ring === 1 ? p.brand : p.scarlet
          ctx.beginPath()
          ctx.arc(x, y, 34 - ring * 6 + flash * 6, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      break
    }
    case 'paper': {
      ctx.fillStyle = p.canvas
      ctx.fillRect(0, 0, W, H)
      const blocks: [string, number][] = [[p.tint, 0.9], [p.brand, 0.85], [p.scarlet, 0.7]]
      blocks.forEach(([color, alpha], i) => {
        const slide = easeOut(((t * 0.8 + i * 0.33 + beat * 0.2) % 2) / 1)
        const x = -300 + ((i * 417 + seed * 97) % 900) + slide * 60
        const y = 340 + i * 420 + Math.sin(t * 0.8 + i) * 30
        ctx.globalAlpha = alpha
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.roundRect(x, y, 620, 300, 56)
        ctx.fill()
      })
      break
    }
  }
  ctx.restore()
}

function kinetic(ctx: CanvasRenderingContext2D, seg: Segment, t: number, color: string, p: Palette): void {
  const hook = seg.kind === 'hook'
  const size = hook ? 118 : 84
  const maxW = SAFE.right - SAFE.left
  ctx.save()
  ctx.font = `800 ${size}px ${p.font}`
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'
  const lines = layoutWords(ctx, seg.text, maxW)
  const lineH = size * 1.12
  const blockH = lines.length * lineH
  const top = (SAFE.top + SAFE.bottom) / 2 - blockH / 2 + size * 0.85
  const u = t - seg.start
  const out = clamp((seg.end - t) / 0.25)
  let n = 0
  lines.forEach((line, li) => {
    const widths = line.map((w) => ctx.measureText(w.word).width)
    const lineW = line.length ? line[line.length - 1].x + widths[widths.length - 1] : 0
    const offset = SAFE.left + (maxW - lineW) / 2
    line.forEach((w, wi) => {
      const k = easeOut((u - n * 0.07) / 0.4)
      n++
      ctx.globalAlpha = k * out
      const rise = (1 - k) * 56
      const pop = 0.88 + 0.12 * k
      const cx = offset + w.x + widths[wi] / 2
      const y = top + li * lineH + rise
      ctx.save()
      ctx.translate(cx, y)
      ctx.scale(pop, pop)
      ctx.fillStyle = color
      ctx.textAlign = 'center'
      ctx.fillText(w.word, 0, 0)
      ctx.restore()
    })
  })
  ctx.restore()
}

function lowerThird(ctx: CanvasRenderingContext2D, artist: string, song: string, p: Palette, light: boolean): void {
  const y = SAFE.bottom + 40
  ctx.save()
  ctx.font = `800 46px ${p.font}`
  const wA = ctx.measureText(artist).width
  ctx.font = `600 36px ${p.font}`
  const wS = ctx.measureText(song).width
  const w = Math.min(SAFE.right - SAFE.left, Math.max(wA, wS) + 70)
  ctx.globalAlpha = light ? 0.92 : 0.68
  ctx.fillStyle = light ? p.paper : p.ink
  ctx.beginPath()
  ctx.roundRect(SAFE.left, y, w, 124, 24)
  ctx.fill()
  ctx.globalAlpha = 1
  ctx.fillStyle = p.brand
  ctx.fillRect(SAFE.left, y + 18, 10, 88)
  ctx.fillStyle = light ? p.ink : p.paper
  ctx.textBaseline = 'alphabetic'
  ctx.font = `800 46px ${p.font}`
  ctx.fillText(fit(ctx, artist, w - 60), SAFE.left + 32, y + 56)
  ctx.font = `600 36px ${p.font}`
  ctx.fillText(fit(ctx, song, w - 60), SAFE.left + 32, y + 100)
  ctx.restore()
}

/** The text cut with an ellipsis to fit `max` pixels. */
export function fit(ctx: CanvasRenderingContext2D, text: string, max: number): string {
  if (ctx.measureText(text).width <= max) return text
  let s = text
  while (s.length > 1 && ctx.measureText(`${s}…`).width > max) s = s.slice(0, -1)
  return `${s}…`
}

function mark(ctx: CanvasRenderingContext2D, p: Palette): void {
  ctx.save()
  ctx.font = `700 30px ${p.font}`
  const w = ctx.measureText(MARK).width + 44
  ctx.globalAlpha = 0.62
  ctx.fillStyle = p.ink
  ctx.beginPath()
  ctx.roundRect(SAFE.left, 168, w, 56, 28)
  ctx.fill()
  ctx.globalAlpha = 1
  ctx.fillStyle = p.paper
  ctx.textBaseline = 'middle'
  ctx.fillText(MARK, SAFE.left + 22, 197)
  ctx.restore()
}

function guides(ctx: CanvasRenderingContext2D, p: Palette): void {
  ctx.save()
  ctx.globalAlpha = 0.22
  ctx.fillStyle = p.scarlet
  ctx.fillRect(SAFE.right, 0, W - SAFE.right, H)
  ctx.fillRect(0, SAFE.bottom + 190, W, H - SAFE.bottom - 190)
  ctx.fillRect(0, 0, W, 150)
  ctx.globalAlpha = 0.9
  ctx.setLineDash([24, 16])
  ctx.lineWidth = 4
  ctx.strokeStyle = p.ok
  ctx.strokeRect(SAFE.left, SAFE.top, SAFE.right - SAFE.left, SAFE.bottom - SAFE.top)
  ctx.restore()
}

export interface Meta {
  artist: string
  song: string
}

/** One frame of the clip at time `t` (seconds). Draws the whole 1080x1920 canvas; nothing outside the context is touched. */
export function drawFrame(ctx: CanvasRenderingContext2D, concept: Pick<Concept, 'hook' | 'beats'>, style: StyleId, meta: Meta, p: Palette, t: number, opts: { guides?: boolean } = {}): void {
  const tl = timeline(concept)
  const time = clamp(t, 0, tl.total - 0.001)
  const seg = segmentAt(tl, time)
  const seed = (hashText(concept.hook) % 628) / 100
  const light = style === 'paper'
  background(ctx, style, p, time, seed, seg.index + 1)
  kinetic(ctx, seg, time, light ? p.ink : p.paper, p)
  lowerThird(ctx, meta.artist, meta.song, p, light)
  mark(ctx, p)
  if (opts.guides) guides(ctx, p)
}
