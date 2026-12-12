'use client'

import { useEffect, useRef, useState } from 'react'
import { engineState } from '../../../domain/fanstudio/engine-state'
import { cropWindow } from '../../../domain/fanstudio/reframe'
import { MAX_SECONDS } from '../../../domain/fanstudio/limits'
import { useT } from '../../../lib/i18n/client'
import { FileButton } from '../../ds/file-button'
import { canRecord } from '../../jackpot/export'
import { audioTapFor } from './audio-tap'
import { EngineNotice } from './engine-notice'
import type { EngineProps } from './types'

const OUT = { w: 720, h: 1280 }

const pickMime = (): 'video/mp4' | 'video/webm' | null => {
  if (typeof MediaRecorder === 'undefined') return null
  if (MediaRecorder.isTypeSupported('video/mp4')) return 'video/mp4'
  if (MediaRecorder.isTypeSupported('video/webm')) return 'video/webm'
  return null
}

/** „Vertical din orizontal”: one wide video in, a 9:16 window the fan slides across, recorded in the browser with its sound. */
/** `autoStart`: the stage's demo makes the clip by itself once the video is loaded (muted, so no gesture is needed in Chrome). */
export function ReframeEngine({ quotaLeft, onStart, onRendered, onBusy, initialSrc, autoStart = false }: EngineProps & { initialSrc?: string; autoStart?: boolean }) {
  const { t } = useT()
  const [ready, setReady] = useState<{ path: 'mediarecorder' | 'none' } | null>(null)
  const [src, setSrc] = useState<string | null>(initialSrc ?? null)
  const [focus, setFocus] = useState(0.5)
  const [share, setShare] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const busy = share !== null
  useEffect(() => onBusy?.(busy), [busy, onBusy])
  const [loaded, setLoaded] = useState(false)
  const started = useRef(false)
  const video = useRef<HTMLVideoElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const id = setTimeout(() => setReady({ path: canRecord() && pickMime() ? 'mediarecorder' : 'none' }), 0)
    return () => clearTimeout(id)
  }, [])

  const draw = () => {
    const v = video.current
    const c = canvas.current
    if (!v || !c || !v.videoWidth) return
    const r = cropWindow({ w: v.videoWidth, h: v.videoHeight }, focus)
    c.getContext('2d')?.drawImage(v, r.x, r.y, r.w, r.h, 0, 0, OUT.w, OUT.h)
  }
  useEffect(draw)

  const onFile = (files: FileList | null) => {
    const f = files?.[0]
    if (!f) return
    setError(null)
    if (src && src.startsWith('blob:')) URL.revokeObjectURL(src)
    setLoaded(false)
    setSrc(URL.createObjectURL(f))
  }

  const state = engineState(ready, quotaLeft)
  const canRender = state === 'ready' && !!src && share === null

  const render = async () => {
    const v = video.current
    const c = canvas.current
    const mime = pickMime()
    if (!v || !c || !mime || !canRender) return
    // the sound: the video's own stream where the browser has it (Chrome, Firefox); otherwise (Safari) one audio graph per video, made once.
    // Playback starts inside the click itself, before the round trip that counts the clip: after an await, iOS may refuse to play with sound.
    const own = (v as HTMLVideoElement & { captureStream?: () => MediaStream }).captureStream
    const tap = own ? null : audioTapFor(v)
    void tap?.context.resume()
    v.currentTime = 0
    v.muted = !!own
    // listened for from the very start: a short video can end during the round trip below
    let endedEarly = false
    const onEarlyEnd = () => {
      endedEarly = true
    }
    v.addEventListener('ended', onEarlyEnd, { once: true })
    const playing = v.play()
    playing.catch(() => {})
    if (!(await onStart())) {
      v.removeEventListener('ended', onEarlyEnd)
      v.pause()
      return
    }
    setError(null)
    setShare(0)
    try {
      await playing
      // the clip records from the beginning: playback already runs (allowed inside the click), it only goes back to 0
      if (!endedEarly) v.currentTime = 0
      const seconds = Math.min(v.duration || MAX_SECONDS, MAX_SECONDS)
      const stream = c.captureStream(30)
      const tracks = own ? own.call(v).getAudioTracks() : (tap?.tracks() ?? [])
      tracks.forEach((tr) => stream.addTrack(tr))
      const rec = new MediaRecorder(stream, { mimeType: mime })
      const chunks: Blob[] = []
      rec.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data)
      const done = new Promise<void>((resolve) => (rec.onstop = () => resolve()))
      rec.start(250)
      const began = performance.now()
      await new Promise<void>((resolve) => {
        let over = false
        const finish = () => {
          if (over) return
          over = true
          v.removeEventListener('ended', finish)
          resolve()
        }
        v.addEventListener('ended', finish)
        if (endedEarly) finish()
        const tick = () => {
          if (over) return
          draw()
          setShare(Math.min(1, v.currentTime / seconds))
          if (v.currentTime >= seconds || v.ended) return finish()
          requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
      })
      v.pause()
      draw()
      // a recorder stopped at once can hand back nothing: it always records for at least half a second
      const early = 500 - (performance.now() - began)
      if (early > 0) await new Promise((r) => setTimeout(r, early))
      rec.stop()
      await done
      // the length of the file is the time it was recorded for, not the length of the source
      const took = Math.min(MAX_SECONDS, Math.max(0.1, (performance.now() - began) / 1000))
      onRendered({ blob: new Blob(chunks, { type: mime }), seconds: Math.round(took * 10) / 10, mime })
    } catch (e) {
      setError(e instanceof Error ? e.message : t('fs.engine.failed'))
    } finally {
      setShare(null)
    }
  }

  // a video rendered on the server can finish loading before React listens for it
  useEffect(() => {
    const v = video.current
    if (v && v.readyState >= 2) setLoaded(true)
  }, [src])

  // once, when the demo video is loaded and the browser can record; not cleared by a later render, or the start would be lost
  useEffect(() => {
    if (!autoStart || started.current || !loaded || state !== 'ready') return
    started.current = true
    setTimeout(() => void render(), 400)
  })

  return (
    <div className="fs-fields" data-testid="fs-engine" data-engine="reframe">
      <FileButton label={t('fs.engine.addVideo')} accept="video/*" onFiles={onFile} data-testid="fs-video-input" />
      {src && (
        <>
          {/* shown small on purpose: Chrome pauses a muted video it cannot see, so the source stays on screen while it is recorded */}
          <video ref={video} src={src} muted playsInline preload="auto" onLoadedData={() => {
            draw()
            setLoaded(true)
          }} onSeeked={draw} className="fs-reframe-source" crossOrigin="anonymous" aria-hidden="true" />
          <canvas ref={canvas} width={OUT.w} height={OUT.h} className="fs-reframe-canvas" data-testid="fs-reframe-preview" />
          <label className="fs-fields">
            <span className="ds-eyebrow">{t('fs.engine.focus')}</span>
            <input type="range" min={0} max={1} step={0.01} value={focus} onChange={(e) => setFocus(Number(e.target.value))} data-testid="fs-focus" />
          </label>
        </>
      )}
      <div className="fs-sticky-cta">
        <button type="button" className="ds-btn" data-variant="primary" data-size="lg" data-testid="fs-render" disabled={!canRender} onClick={render}>
          {share === null ? t('fs.make') : t('fs.making', { pct: Math.round(share * 100) })}
        </button>
      </div>
      <EngineNotice state={state} />
      {error && (
        <p className="ds-subtitle" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
