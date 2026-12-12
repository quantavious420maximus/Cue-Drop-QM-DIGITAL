import { rng } from '../../../domain/jackpot/demo-track'
import type { AssetRef } from '../../../domain/jackpot/montage-plan'
import { readPalette, type Palette } from '../render'
import type { Source } from './frame'

/**
 * The pictures of a montage, in the browser: the ones a person chose (an image or a short video, decoded here and never sent anywhere) and the demo
 * ones, drawn in this project on a canvas from the design tokens, belonging to nobody.
 */
export interface Asset {
  id: string
  ref: AssetRef
  source: Source
  /** A video element, when the asset is a video. */
  video: HTMLVideoElement | null
  /** For the person: the file's name, or „material de demo”. */
  label: string
  demo: boolean
  /** A small picture for the list. */
  thumb: string
  dispose(): void
}

const SIZE = { w: 720, h: 1280 }

function thumbOf(image: CanvasImageSource, w: number, h: number): string {
  const c = document.createElement('canvas')
  c.width = 72
  c.height = 128
  const ctx = c.getContext('2d')
  if (!ctx) return ''
  const k = Math.max(c.width / w, c.height / h)
  ctx.drawImage(image, (c.width - w * k) / 2, (c.height - h * k) / 2, w * k, h * k)
  return c.toDataURL('image/jpeg', 0.6)
}

/** Six abstract scenes from the tokens: each a different composition, the same every time. */
export function demoImages(label: string, count = 6, p: Palette = readPalette()): Asset[] {
  const colors = [p.brand, p.deep, p.scarlet, p.tint, p.ok, p.warn]
  return Array.from({ length: count }, (_, i) => {
    const c = document.createElement('canvas')
    c.width = SIZE.w
    c.height = SIZE.h
    const ctx = c.getContext('2d') as CanvasRenderingContext2D
    const r = rng(1000 + i * 17)
    const a = colors[i % colors.length]
    const b = colors[(i + 2) % colors.length]
    const g = ctx.createLinearGradient(0, 0, SIZE.w * (i % 2), SIZE.h)
    g.addColorStop(0, a)
    g.addColorStop(1, p.ink)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, SIZE.w, SIZE.h)
    // shapes: circles, bars or rings depending on the scene
    for (let k = 0; k < 9; k++) {
      ctx.globalAlpha = 0.25 + r() * 0.5
      ctx.fillStyle = k % 2 ? b : p.paper
      const x = r() * SIZE.w
      const y = r() * SIZE.h
      const s = 60 + r() * 260
      ctx.beginPath()
      if (i % 3 === 0) ctx.arc(x, y, s / 2, 0, Math.PI * 2)
      else if (i % 3 === 1) ctx.roundRect(x - s, y - 40, s * 2, 80, 40)
      else {
        ctx.arc(x, y, s / 2, 0, Math.PI * 2)
        ctx.lineWidth = 18
        ctx.strokeStyle = p.paper
        ctx.stroke()
      }
      ctx.fill()
    }
    ctx.globalAlpha = 1
    return {
      id: `demo-${i}`,
      ref: { kind: 'image' as const, seconds: 0 },
      source: { image: c, w: SIZE.w, h: SIZE.h },
      video: null,
      label,
      demo: true,
      thumb: thumbOf(c, SIZE.w, SIZE.h),
      dispose: () => undefined,
    }
  })
}

/** Decodes an image or a short video file into an asset. Throws a short reason when the browser cannot read it. */
export async function assetFromFile(file: File, index: number): Promise<Asset> {
  if (file.type.startsWith('image/')) {
    const bmp = await createImageBitmap(file)
    return { id: `file-${index}`, ref: { kind: 'image', seconds: 0 }, source: { image: bmp, w: bmp.width, h: bmp.height }, video: null, label: file.name, demo: false, thumb: thumbOf(bmp, bmp.width, bmp.height), dispose: () => bmp.close() }
  }
  if (file.type.startsWith('video/')) {
    const url = URL.createObjectURL(file)
    const el = document.createElement('video')
    el.muted = true
    el.playsInline = true
    el.preload = 'auto'
    el.src = url
    await new Promise<void>((resolve, reject) => {
      el.onloadeddata = () => resolve()
      el.onerror = () => reject(new Error('video'))
    })
    if (!(el.duration > 0) || !Number.isFinite(el.duration)) throw new Error('video')
    return { id: `file-${index}`, ref: { kind: 'video', seconds: el.duration }, source: { image: el, w: el.videoWidth, h: el.videoHeight }, video: el, label: file.name, demo: false, thumb: thumbOf(el, el.videoWidth, el.videoHeight), dispose: () => URL.revokeObjectURL(url) }
  }
  throw new Error('type')
}

/** Moves a video to a time and waits until the frame is there (with a short limit, so a stuck decoder does not stall a render). */
export function seek(el: HTMLVideoElement, time: number): Promise<void> {
  const t = Math.min(Math.max(0, time), Math.max(0, el.duration - 0.05))
  if (Math.abs(el.currentTime - t) < 0.001 && el.readyState >= 2) return Promise.resolve()
  return new Promise((resolve) => {
    const done = () => {
      el.removeEventListener('seeked', done)
      clearTimeout(timer)
      resolve()
    }
    const timer = setTimeout(done, 1500)
    el.addEventListener('seeked', done)
    el.currentTime = t
  })
}
