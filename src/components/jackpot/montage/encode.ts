import { cutSegment } from '../../../domain/jackpot/audio'
import { FPS, type MontagePlan } from '../../../domain/jackpot/montage-plan'
import { H, W, type Palette } from '../render'
import { cutAt, drawMontageFrame, type Overlay, type Source } from './frame'
import { seek, type Asset } from './sources'
import type { Track } from './decode'

/**
 * Making the file, entirely in this browser. Two ways, and a third that is not a file:
 *  - `webcodecs`: every frame is drawn, encoded (H.264, or VP9 where H.264 is missing) and put into an MP4 with the song's AAC (or Opus) track. Faster
 *    than real time, exact frames, an MP4 that plays everywhere. The muxer is `mp4-muxer` (MIT).
 *  - `mediarecorder`: the canvas and the song are recorded as they play, in real time, into WebM (or MP4 where the browser can).
 *  - `none`: the browser can encode neither; the page then shows an animated preview and says that it is a preview.
 * Nothing is uploaded: the song, the pictures and the result stay in the page.
 */
export type EncoderPath = 'webcodecs' | 'mediarecorder' | 'none'

export interface Capabilities {
  path: EncoderPath
  container: 'mp4' | 'webm' | null
  /** WebCodecs: the codec strings and the names the muxer wants. */
  video?: { codec: string; mux: 'avc' | 'vp9' }
  audio?: { codec: string; mux: 'aac' | 'opus' }
  /** MediaRecorder: the MIME type chosen. */
  mime?: string
  /** True when the person (or a test) switched encoding off on purpose. */
  forced: boolean
}

export const OUT = { width: 720, height: 1280 } as const
const VIDEO_BITRATE = 3_000_000
const AUDIO_BITRATE = 128_000
const VIDEO_CODECS = [
  { codec: 'avc1.640028', mux: 'avc' as const },
  { codec: 'avc1.4d0028', mux: 'avc' as const },
  { codec: 'avc1.42001f', mux: 'avc' as const },
  { codec: 'vp09.00.31.08', mux: 'vp9' as const },
]
const AUDIO_CODECS = [
  { codec: 'mp4a.40.2', mux: 'aac' as const },
  { codec: 'opus', mux: 'opus' as const },
]
const RECORDER_MIMES = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']

/**
 * Whether the page was asked to behave as a browser with less: `?encoder=none` (cannot encode at all) or `?encoder=recorder` (no WebCodecs). Only for
 * checking the fallbacks; it can switch things off, never on.
 */
export const encoderForced = (): 'none' | 'recorder' | null => {
  const v = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('encoder') : null
  return v === 'none' || v === 'recorder' ? v : null
}

/** What this browser can do, found by asking it. Never throws. */
export async function detectEncoder(sampleRate = 44100, force = encoderForced()): Promise<Capabilities> {
  if (force === 'none') return { path: 'none', container: null, forced: true }
  try {
    if (force !== 'recorder' && typeof VideoEncoder !== 'undefined' && typeof AudioEncoder !== 'undefined' && typeof VideoFrame !== 'undefined' && typeof AudioData !== 'undefined') {
      let video: Capabilities['video']
      for (const v of VIDEO_CODECS) {
        const r = await VideoEncoder.isConfigSupported({ codec: v.codec, width: OUT.width, height: OUT.height, bitrate: VIDEO_BITRATE, framerate: FPS })
        if (r.supported) {
          video = v
          break
        }
      }
      let audio: Capabilities['audio']
      for (const a of AUDIO_CODECS) {
        const r = await AudioEncoder.isConfigSupported({ codec: a.codec, sampleRate, numberOfChannels: 2, bitrate: AUDIO_BITRATE })
        if (r.supported) {
          audio = a
          break
        }
      }
      if (video && audio) return { path: 'webcodecs', container: 'mp4', video, audio, forced: false }
    }
  } catch {
    // fall through to the recorder
  }
  try {
    if (typeof MediaRecorder !== 'undefined' && typeof HTMLCanvasElement !== 'undefined' && typeof HTMLCanvasElement.prototype.captureStream === 'function' && typeof AudioContext !== 'undefined') {
      const mime = RECORDER_MIMES.find((m) => MediaRecorder.isTypeSupported(m))
      if (mime) return { path: 'mediarecorder', container: mime.startsWith('video/mp4') ? 'mp4' : 'webm', mime, forced: false }
    }
  } catch {
    // no recorder either
  }
  return { path: 'none', container: null, forced: false }
}

export interface RenderJob {
  plan: MontagePlan
  assets: Asset[]
  track: Track
  palette: Palette
  overlay: Overlay
}

export interface RenderResult {
  blob: Blob
  container: 'mp4' | 'webm'
  width: number
  height: number
  fps: number
  seconds: number
  via: 'webcodecs' | 'mediarecorder'
  /** How long making it took, milliseconds. */
  took: number
}

const aborted = (signal?: AbortSignal): void => {
  if (signal?.aborted) throw new DOMException('Anulat', 'AbortError')
}
const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0))

function newCanvas(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas')
  canvas.width = OUT.width
  canvas.height = OUT.height
  const ctx = canvas.getContext('2d', { alpha: false }) as CanvasRenderingContext2D
  ctx.setTransform(OUT.width / W, 0, 0, OUT.height / H, 0, 0)
  return { canvas, ctx }
}

const sourcesOf = (assets: Asset[]): Source[] => assets.map((a) => a.source)

/** Puts the videos of the shot that is on screen at the right frame (a short video loops under a longer shot). */
async function readyVideos(job: RenderJob, t: number): Promise<void> {
  const { cut } = cutAt(job.plan, t)
  const a = job.assets[cut.asset]
  if (a?.video) await seek(a.video, cut.inPoint + ((t - cut.start) % Math.max(0.1, a.video.duration)))
}

async function viaWebCodecs(job: RenderJob, caps: Capabilities, onProgress: (share: number) => void, signal?: AbortSignal): Promise<RenderResult> {
  const t0 = performance.now()
  const { Muxer, ArrayBufferTarget } = await import('mp4-muxer')
  const video = caps.video as NonNullable<Capabilities['video']>
  const audio = caps.audio as NonNullable<Capabilities['audio']>
  const sr = job.track.sampleRate
  const target = new ArrayBufferTarget()
  const muxer = new Muxer({ target, video: { codec: video.mux, width: OUT.width, height: OUT.height, frameRate: FPS }, audio: { codec: audio.mux, numberOfChannels: 2, sampleRate: sr }, fastStart: 'in-memory' })
  let failure: Error | null = null
  const venc = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: (e) => (failure = e) })
  venc.configure({ codec: video.codec, width: OUT.width, height: OUT.height, bitrate: VIDEO_BITRATE, framerate: FPS })
  const aenc = new AudioEncoder({ output: (c, m) => muxer.addAudioChunk(c, m), error: (e) => (failure = e) })
  aenc.configure({ codec: audio.codec, sampleRate: sr, numberOfChannels: 2, bitrate: AUDIO_BITRATE })
  try {
    const { canvas, ctx } = newCanvas()
    const sources = sourcesOf(job.assets)
    const frames = Math.round(job.plan.duration * FPS)
    for (let i = 0; i < frames; i++) {
      aborted(signal)
      if (failure) throw failure
      const t = i / FPS
      await readyVideos(job, t)
      drawMontageFrame(ctx, job.plan, sources, t, job.palette, job.overlay)
      const frame = new VideoFrame(canvas, { timestamp: Math.round((i * 1e6) / FPS), duration: Math.round(1e6 / FPS) })
      venc.encode(frame, { keyFrame: i % (FPS * 2) === 0 })
      frame.close()
      while (venc.encodeQueueSize > 6) await tick()
      if (i % 3 === 0) {
        onProgress((i / frames) * 0.92)
        await tick()
      }
    }
    // the song: the stretch the plan chose, faded at both ends, in chunks
    const [l, r] = cutSegment(job.track.channels, sr, job.plan.audio.start, job.plan.duration)
    const chunk = 4096
    for (let off = 0; off < l.length; off += chunk) {
      aborted(signal)
      const n = Math.min(chunk, l.length - off)
      const data = new Float32Array(n * 2)
      data.set(l.subarray(off, off + n), 0)
      data.set(r.subarray(off, off + n), n)
      const ad = new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round((off / sr) * 1e6), data })
      aenc.encode(ad)
      ad.close()
      while (aenc.encodeQueueSize > 12) await tick()
    }
    onProgress(0.95)
    await venc.flush()
    await aenc.flush()
    if (failure) throw failure
    muxer.finalize()
    onProgress(1)
    const blob = new Blob([target.buffer], { type: 'video/mp4' })
    return { blob, container: 'mp4', width: OUT.width, height: OUT.height, fps: FPS, seconds: job.plan.duration, via: 'webcodecs', took: performance.now() - t0 }
  } finally {
    if (venc.state !== 'closed') venc.close()
    if (aenc.state !== 'closed') aenc.close()
  }
}

async function viaRecorder(job: RenderJob, caps: Capabilities, onProgress: (share: number) => void, signal?: AbortSignal): Promise<RenderResult> {
  const t0 = performance.now()
  const { canvas, ctx } = newCanvas()
  const sources = sourcesOf(job.assets)
  const sr = job.track.sampleRate
  const [l, r] = cutSegment(job.track.channels, sr, job.plan.audio.start, job.plan.duration)
  const actx = new AudioContext({ sampleRate: sr })
  const dest = actx.createMediaStreamDestination()
  const buf = actx.createBuffer(2, l.length, sr)
  buf.copyToChannel(l as Float32Array<ArrayBuffer>, 0)
  buf.copyToChannel(r as Float32Array<ArrayBuffer>, 1)
  const node = actx.createBufferSource()
  node.buffer = buf
  node.connect(dest)
  const stream = canvas.captureStream(FPS)
  const mixed = new MediaStream([...stream.getVideoTracks(), ...dest.stream.getAudioTracks()])
  const rec = new MediaRecorder(mixed, { mimeType: caps.mime, videoBitsPerSecond: VIDEO_BITRATE, audioBitsPerSecond: AUDIO_BITRATE })
  const chunks: Blob[] = []
  rec.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data)
  }
  const done = new Promise<void>((resolve, reject) => {
    rec.onstop = () => resolve()
    rec.onerror = () => reject(new Error('Înregistrarea a eșuat.'))
  })
  try {
    drawMontageFrame(ctx, job.plan, sources, 0, job.palette, job.overlay)
    await actx.resume()
    rec.start(250)
    node.start()
    const start = performance.now()
    await new Promise<void>((resolve, reject) => {
      const timer = setInterval(() => {
        try {
          aborted(signal)
        } catch (e) {
          clearInterval(timer)
          reject(e)
          return
        }
        const t = (performance.now() - start) / 1000
        const x = Math.min(t, job.plan.duration - 1e-3)
        const { cut } = cutAt(job.plan, x)
        const a = job.assets[cut.asset]
        if (a?.video) void seek(a.video, cut.inPoint + ((x - cut.start) % Math.max(0.1, a.video.duration)))
        drawMontageFrame(ctx, job.plan, sources, x, job.palette, job.overlay)
        onProgress(Math.min(1, t / job.plan.duration))
        if (t >= job.plan.duration) {
          clearInterval(timer)
          resolve()
        }
      }, 1000 / FPS)
    })
    await new Promise((res) => setTimeout(res, 200))
    rec.stop()
    await done
    const type = (caps.mime ?? 'video/webm').split(';')[0]
    return { blob: new Blob(chunks, { type }), container: caps.container ?? 'webm', width: OUT.width, height: OUT.height, fps: FPS, seconds: job.plan.duration, via: 'mediarecorder', took: performance.now() - t0 }
  } finally {
    stream.getTracks().forEach((x) => x.stop())
    void actx.close()
  }
}

/** Makes the file by the path the browser can. Throws when it has none (the caller shows the preview instead) or when the person cancels. */
export function renderClip(job: RenderJob, caps: Capabilities, onProgress: (share: number) => void, signal?: AbortSignal): Promise<RenderResult> {
  if (caps.path === 'webcodecs') return viaWebCodecs(job, caps, onProgress, signal)
  if (caps.path === 'mediarecorder') return viaRecorder(job, caps, onProgress, signal)
  return Promise.reject(new Error('Browserul nu poate coda video.'))
}

/**
 * The animated preview: the plan drawn in time with the song, on a canvas that is on screen. It is what the page shows when the browser cannot make
 * a file, and a quick look before a file is made. Returns what stops it. Not a file; the page labels it so.
 */
export function playPreview(job: RenderJob, canvas: HTMLCanvasElement, onEnd: () => void): () => void {
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0)
  const sources = sourcesOf(job.assets)
  const sr = job.track.sampleRate
  const [l, r] = cutSegment(job.track.channels, sr, job.plan.audio.start, job.plan.duration)
  let actx: AudioContext | null = null
  let node: AudioBufferSourceNode | null = null
  let raf = 0
  let stopped = false
  try {
    actx = new AudioContext({ sampleRate: sr })
    const buf = actx.createBuffer(2, l.length, sr)
    buf.copyToChannel(l as Float32Array<ArrayBuffer>, 0)
    buf.copyToChannel(r as Float32Array<ArrayBuffer>, 1)
    node = actx.createBufferSource()
    node.buffer = buf
    node.connect(actx.destination)
    void actx.resume().then(() => node?.start())
  } catch {
    actx = null
  }
  const start = performance.now()
  const stop = () => {
    if (stopped) return
    stopped = true
    cancelAnimationFrame(raf)
    try {
      node?.stop()
    } catch {
      // not started
    }
    void actx?.close()
    onEnd()
  }
  const loop = () => {
    if (stopped) return
    const t = (performance.now() - start) / 1000
    if (t >= job.plan.duration) return stop()
    const { cut } = cutAt(job.plan, t)
    const a = job.assets[cut.asset]
    if (a?.video) void seek(a.video, cut.inPoint + ((t - cut.start) % Math.max(0.1, a.video.duration)))
    drawMontageFrame(ctx, job.plan, sources, t, job.palette, job.overlay)
    raf = requestAnimationFrame(loop)
  }
  raf = requestAnimationFrame(loop)
  return stop
}

/** A still of the clip at time `t`, drawn at the size of `canvas`. */
export function drawStill(job: RenderJob, canvas: HTMLCanvasElement, t: number): void {
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0)
  drawMontageFrame(ctx, job.plan, sourcesOf(job.assets), t, job.palette, job.overlay)
}

export const clipFileName = (artist: string, song: string, variant: number, container: 'mp4' | 'webm'): string => {
  const slug = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30)
  return `jackpot-${slug(artist)}-${slug(song)}-${variant + 1}.${container}`
}
