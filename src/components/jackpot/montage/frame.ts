import type { Cut, MontagePlan, TextCue } from '../../../domain/jackpot/montage-plan'
import { TEMPLATES } from '../../../domain/jackpot/montage-templates'
import { clamp, easeOut, fit, H, layoutWords, SAFE, W, type Palette } from '../render'

/**
 * One frame of a montage, a pure function of the plan, the pictures and the time. It draws on a 1080x1920 canvas; the caller scales the context.
 * No picture is read from anywhere but `sources`, and nothing here knows whether the frame is going to a file or to the screen.
 */
export interface Source {
  image: CanvasImageSource
  w: number
  h: number
}

export interface Overlay {
  artist: string
  song: string
  /** The permanent mark: that the clip was made by a program (and that its material is for demonstration). */
  mark: string
}

export const cutAt = (plan: Pick<MontagePlan, 'cuts' | 'duration'>, t: number): { cut: Cut; index: number } => {
  const x = clamp(t, 0, plan.duration - 1e-4)
  const index = plan.cuts.findIndex((c) => x >= c.start && x < c.end)
  const i = index === -1 ? plan.cuts.length - 1 : index
  return { cut: plan.cuts[i], index: i }
}

/** The picture of a shot, covering the frame, with the shot's move: a slow push in or out, or a slide. */
function picture(ctx: CanvasRenderingContext2D, s: Source, cut: Cut, t: number): void {
  const k = clamp((t - cut.start) / Math.max(0.001, cut.end - cut.start))
  const base = Math.max(W / s.w, H / s.h)
  const zoom = cut.motion === 'zoom-in' ? 1.02 + 0.14 * k : cut.motion === 'zoom-out' ? 1.16 - 0.14 * k : 1.14
  const dw = s.w * base * zoom
  const dh = s.h * base * zoom
  const slide = cut.motion === 'pan-left' ? 0.5 - k : cut.motion === 'pan-right' ? k - 0.5 : 0
  const dx = (W - dw) / 2 + slide * (dw - W)
  const dy = (H - dh) / 2
  ctx.drawImage(s.image, dx, dy, dw, dh)
}

function grade(ctx: CanvasRenderingContext2D, g: Cut['grade'], p: Palette): void {
  if (g === 'none') return
  ctx.save()
  if (g === 'mono') {
    ctx.globalCompositeOperation = 'saturation'
    ctx.fillStyle = 'hsl(0 0% 50%)'
    ctx.fillRect(0, 0, W, H)
  } else {
    ctx.globalCompositeOperation = 'soft-light'
    ctx.globalAlpha = 0.5
    ctx.fillStyle = g === 'warm' ? p.warn : p.brand
    ctx.fillRect(0, 0, W, H)
  }
  ctx.restore()
}

/** A soft dark band at the top and the bottom, so that text on any picture can be read: stacked bands, since the tokens carry no alpha. */
function scrim(ctx: CanvasRenderingContext2D, p: Palette): void {
  ctx.save()
  ctx.fillStyle = p.ink
  const bands = 18
  for (let i = 0; i < bands; i++) {
    ctx.globalAlpha = 0.04
    const hb = (H * 0.38) / bands
    ctx.fillRect(0, H - (i + 1) * hb, W, (i + 1) * hb)
    ctx.fillRect(0, 0, W, (bands - i) * hb * 0.5)
  }
  ctx.restore()
}

interface Block {
  lines: { word: string; x: number; width: number }[][]
  lineH: number
  width: number
  height: number
}

function block(ctx: CanvasRenderingContext2D, text: string, size: number, maxW: number, fontFamily: string): Block {
  ctx.font = `800 ${size}px ${fontFamily}`
  const laid = layoutWords(ctx, text, maxW)
  const lines = laid.map((l) => l.map((w) => ({ word: w.word, x: w.x, width: ctx.measureText(w.word).width })))
  const lineH = size * 1.14
  const width = Math.max(1, ...lines.map((l) => (l.length ? l[l.length - 1].x + l[l.length - 1].width : 0)))
  return { lines, lineH, width, height: lines.length * lineH }
}

/** The words of a block, each arriving in turn; `reveal` is how many seconds in the cue is. */
function drawBlock(ctx: CanvasRenderingContext2D, b: Block, cx: number, top: number, u: number, out: number, step: number, color: string, stroke: string | null): void {
  let n = 0
  b.lines.forEach((line, li) => {
    const lineW = line.length ? line[line.length - 1].x + line[line.length - 1].width : 0
    const left = cx - lineW / 2
    for (const w of line) {
      const k = easeOut((u - n * step) / 0.3)
      n++
      if (k <= 0) continue
      ctx.save()
      ctx.globalAlpha = k * out
      const y = top + li * b.lineH + b.lineH * 0.8 + (1 - k) * 40
      ctx.translate(left + w.x + w.width / 2, y)
      const pop = 0.9 + 0.1 * k
      ctx.scale(pop, pop)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'alphabetic'
      if (stroke) {
        ctx.lineJoin = 'round'
        ctx.lineWidth = 14
        ctx.strokeStyle = stroke
        ctx.strokeText(w.word, 0, 0)
      }
      ctx.fillStyle = color
      ctx.fillText(w.word, 0, 0)
      ctx.restore()
    }
  })
}

function text(ctx: CanvasRenderingContext2D, cue: TextCue, layout: 'bubble' | 'center' | 'quote', t: number, p: Palette): void {
  const u = t - cue.start
  const out = clamp((cue.end - t) / 0.25)
  const maxW = SAFE.right - SAFE.left
  const hook = cue.role === 'hook'
  if (cue.role === 'label') {
    ctx.save()
    ctx.font = `800 54px ${p.font}`
    const w = ctx.measureText(cue.text).width + 64
    const k = easeOut(u / 0.3)
    ctx.globalAlpha = k * out
    ctx.translate(0, (1 - k) * -30)
    ctx.fillStyle = p.brand
    ctx.beginPath()
    ctx.roundRect(SAFE.left, 252, w, 96, 48)
    ctx.fill()
    ctx.fillStyle = p.paper
    ctx.textBaseline = 'middle'
    ctx.fillText(cue.text, SAFE.left + 32, 301)
    ctx.restore()
    return
  }
  const size = layout === 'quote' ? (hook ? 112 : 100) : hook ? 104 : 84
  const b = block(ctx, cue.text, size, maxW - (layout === 'bubble' ? 90 : 0), p.font)
  ctx.save()
  if (layout === 'bubble') {
    const pad = 46
    const top = SAFE.top + 130
    const k = easeOut(u / 0.28)
    ctx.globalAlpha = k * out
    ctx.fillStyle = p.paper
    ctx.beginPath()
    ctx.roundRect((W - b.width) / 2 - pad, top - pad * 0.7, b.width + pad * 2, b.height + pad * 1.2, 52)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(W / 2 - 40, top - pad * 0.7 + b.height + pad * 1.2 - 2)
    ctx.lineTo(W / 2 - 70, top + b.height + pad * 1.2 + 30)
    ctx.lineTo(W / 2 + 10, top - pad * 0.7 + b.height + pad * 1.2 - 2)
    ctx.fill()
    ctx.globalAlpha = 1
    drawBlock(ctx, b, W / 2, top, u, out, 0.06, p.ink, null)
  } else {
    const top = layout === 'quote' ? (SAFE.top + SAFE.bottom) / 2 - b.height / 2 : SAFE.bottom - b.height - 40
    drawBlock(ctx, b, (SAFE.left + SAFE.right) / 2, top, u, out, layout === 'quote' ? 0.14 : 0.07, p.paper, p.ink)
  }
  ctx.restore()
}

function lowerThird(ctx: CanvasRenderingContext2D, o: Overlay, p: Palette): void {
  const y = SAFE.bottom + 40
  ctx.save()
  ctx.font = `800 46px ${p.font}`
  const wA = ctx.measureText(o.artist).width
  ctx.font = `600 36px ${p.font}`
  const wS = ctx.measureText(o.song).width
  const w = Math.min(SAFE.right - SAFE.left, Math.max(wA, wS) + 70)
  ctx.globalAlpha = 0.72
  ctx.fillStyle = p.ink
  ctx.beginPath()
  ctx.roundRect(SAFE.left, y, w, 124, 24)
  ctx.fill()
  ctx.globalAlpha = 1
  ctx.fillStyle = p.brand
  ctx.fillRect(SAFE.left, y + 18, 10, 88)
  ctx.fillStyle = p.paper
  ctx.textBaseline = 'alphabetic'
  ctx.font = `800 46px ${p.font}`
  ctx.fillText(fit(ctx, o.artist, w - 60), SAFE.left + 32, y + 56)
  ctx.font = `600 36px ${p.font}`
  ctx.fillText(fit(ctx, o.song, w - 60), SAFE.left + 32, y + 100)
  ctx.restore()
}

function mark(ctx: CanvasRenderingContext2D, label: string, p: Palette): void {
  ctx.save()
  ctx.font = `700 30px ${p.font}`
  const w = Math.min(W - 2 * SAFE.left, ctx.measureText(label).width + 44)
  ctx.globalAlpha = 0.7
  ctx.fillStyle = p.ink
  ctx.beginPath()
  ctx.roundRect(SAFE.left, 168, w, 56, 28)
  ctx.fill()
  ctx.globalAlpha = 1
  ctx.fillStyle = p.paper
  ctx.textBaseline = 'middle'
  ctx.fillText(fit(ctx, label, w - 44), SAFE.left + 22, 197)
  ctx.restore()
}

/** The frame at time `t` (seconds of the clip). */
export function drawMontageFrame(ctx: CanvasRenderingContext2D, plan: MontagePlan, sources: Source[], t: number, p: Palette, overlay: Overlay): void {
  const time = clamp(t, 0, plan.duration - 1e-4)
  const { cut } = cutAt(plan, time)
  const tpl = TEMPLATES[plan.template]
  ctx.save()
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.fillStyle = p.ink
  ctx.fillRect(0, 0, W, H)
  const src = sources[cut.asset]
  if (src) picture(ctx, src, cut, time)
  grade(ctx, cut.grade, p)
  if (cut.flash) {
    const f = clamp(1 - (time - cut.start) / 0.2)
    if (f > 0) {
      ctx.globalAlpha = f * 0.6
      ctx.fillStyle = p.paper
      ctx.fillRect(0, 0, W, H)
      ctx.globalAlpha = 1
    }
  }
  scrim(ctx, p)
  for (const cue of plan.texts) if (time >= cue.start && time < cue.end) text(ctx, cue, tpl.text.layout, time, p)
  lowerThird(ctx, overlay, p)
  mark(ctx, overlay.mark, p)
  ctx.restore()
}
