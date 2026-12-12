import type { Concept, StyleId } from '../../domain/jackpot/types'
import { drawFrame, H, POSTER_TIME, readPalette, timeline, W, type Meta } from './render'

/**
 * Export, entirely in the browser: the canvas is recorded with `captureStream()` and `MediaRecorder`, the file is handed to the person as a download.
 * Nothing is sent to the server. Without `MediaRecorder` there is a PNG storyboard instead.
 */
export interface Format {
  id: 'webm' | 'mp4'
  label: string
  mime: string
  ext: string
}

const CANDIDATES: { id: Format['id']; label: string; ext: string; mimes: string[] }[] = [
  { id: 'webm', label: 'WebM', ext: 'webm', mimes: ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'] },
  { id: 'mp4', label: 'MP4', ext: 'mp4', mimes: ['video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/mp4'] },
]

export const canRecord = (): boolean => typeof MediaRecorder !== 'undefined' && typeof HTMLCanvasElement !== 'undefined' && typeof HTMLCanvasElement.prototype.captureStream === 'function'

/** The formats this browser can record: WebM almost everywhere, MP4 where the browser supports it. */
export function supportedFormats(): Format[] {
  if (!canRecord()) return []
  const out: Format[] = []
  for (const c of CANDIDATES) {
    const mime = c.mimes.find((m) => MediaRecorder.isTypeSupported(m))
    if (mime) out.push({ id: c.id, label: c.label, mime, ext: c.ext })
  }
  return out
}

export const fileName = (meta: Meta, index: number, ext: string): string => {
  const slug = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30)
  return `jackpot-${slug(meta.artist)}-${slug(meta.song)}-${index + 1}.${ext}`
}

export function download(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

/** Records the whole clip in real time at 1080x1920, 30 frames a second, no sound. */
export function recordClip(concept: Pick<Concept, 'hook' | 'beats'>, style: StyleId, meta: Meta, format: Format, onProgress?: (share: number) => void): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')
    if (!ctx) return reject(new Error('Canvasul nu e disponibil.'))
    const palette = readPalette()
    const { total } = timeline(concept)
    drawFrame(ctx, concept, style, meta, palette, 0)
    const stream = canvas.captureStream(30)
    const chunks: Blob[] = []
    const recorder = new MediaRecorder(stream, { mimeType: format.mime, videoBitsPerSecond: 6_000_000 })
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data)
    }
    recorder.onerror = () => reject(new Error('Înregistrarea a eșuat.'))
    recorder.onstop = () => {
      stream.getTracks().forEach((tr) => tr.stop())
      resolve(new Blob(chunks, { type: format.mime.split(';')[0] }))
    }
    recorder.start(250)
    const t0 = performance.now()
    const tick = setInterval(() => {
      const t = (performance.now() - t0) / 1000
      drawFrame(ctx, concept, style, meta, palette, Math.min(t, total))
      onProgress?.(Math.min(1, t / total))
      if (t >= total) {
        clearInterval(tick)
        setTimeout(() => recorder.stop(), 150)
      }
    }, 1000 / 30)
  })
}

/** The storyboard: the hook and each beat as a still, side by side, as one PNG. For browsers without `MediaRecorder`. */
export function storyboardPng(concept: Pick<Concept, 'hook' | 'beats'>, style: StyleId, meta: Meta): Promise<Blob> {
  const { segments } = timeline(concept)
  const fw = 270
  const fh = 480
  const cols = Math.min(4, segments.length)
  const rows = Math.ceil(segments.length / cols)
  const sheet = document.createElement('canvas')
  sheet.width = cols * fw
  sheet.height = rows * fh
  const sctx = sheet.getContext('2d')
  const frame = document.createElement('canvas')
  frame.width = W
  frame.height = H
  const fctx = frame.getContext('2d')
  if (!sctx || !fctx) return Promise.reject(new Error('Canvasul nu e disponibil.'))
  const palette = readPalette()
  segments.forEach((seg, i) => {
    const t = seg.kind === 'hook' ? POSTER_TIME : (seg.start + seg.end) / 2 + 0.3
    drawFrame(fctx, concept, style, meta, palette, Math.min(t, seg.end - 0.05))
    sctx.drawImage(frame, (i % cols) * fw, Math.floor(i / cols) * fh, fw, fh)
  })
  return new Promise((resolve, reject) => sheet.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG-ul nu s-a putut face.'))), 'image/png'))
}
