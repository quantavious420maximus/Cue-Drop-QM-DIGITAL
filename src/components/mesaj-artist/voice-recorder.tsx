'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { VOICE_MAX_SECONDS } from '../../domain/mesaj-artist/types'
import type { VoiceView } from '../../domain/mesaj-artist/views'
import { useT } from '../../lib/i18n/client'
import { formatDate, formatTime } from '../../lib/i18n/lang'
import type { Done } from '../../lib/mesaj-artist-server'
import { Button } from '../ds/button'
import { refusalText } from './errors'
import { levelOf, pickVoiceMime, voiceApi, type RecorderPhase } from './voice'

interface Take {
  blob: Blob
  url: string
  seconds: number
}

/**
 * „Înregistrează vocea”, on the artist's own page: a few seconds from the microphone, with the level and the time while it records, then listen, record again
 * or send to the organiser. The recording is kept as the artist's sample and is NOT what the clips are spoken with (the page says so in one plain sentence).
 * Nothing plays by itself: the artist presses play on the browser's own control. The microphone is released the moment the recording stops.
 */
export function VoiceRecorder({ slug, consent, voice }: { slug: string; consent: boolean; voice: VoiceView | null }) {
  const { t, lang } = useT()
  const router = useRouter()
  const [phase, setPhase] = useState<RecorderPhase>('idle')
  const [seconds, setSeconds] = useState(0)
  const [level, setLevel] = useState(0)
  const [take, setTake] = useState<Take | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const live = useRef<{ recorder: MediaRecorder; stream: MediaStream; audio: AudioContext | null; raf: number; timer: ReturnType<typeof setInterval> | null; started: number } | null>(null)
  const takeUrl = useRef<string | null>(null)

  const release = useCallback(() => {
    const l = live.current
    if (!l) return
    live.current = null
    if (l.timer) clearInterval(l.timer)
    cancelAnimationFrame(l.raf)
    for (const track of l.stream.getTracks()) track.stop()
    void l.audio?.close().catch(() => undefined)
  }, [])

  useEffect(
    () => () => {
      const l = live.current
      if (l && l.recorder.state !== 'inactive') {
        l.recorder.onstop = null
        l.recorder.stop()
      }
      release()
      if (takeUrl.current) URL.revokeObjectURL(takeUrl.current)
    },
    [release],
  )

  const drop = (): void => {
    if (takeUrl.current) URL.revokeObjectURL(takeUrl.current)
    takeUrl.current = null
    setTake(null)
  }

  const stop = useCallback(() => {
    const l = live.current
    if (l && l.recorder.state !== 'inactive') l.recorder.stop()
  }, [])

  const start = async (): Promise<void> => {
    setError(null)
    setNote(null)
    drop()
    const mime = typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia ? null : pickVoiceMime((m) => MediaRecorder.isTypeSupported(m))
    if (mime === null) return setError(t('ma.voice.err.unsupported'))
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      return setError(t('ma.voice.err.mic'))
    }
    const chunks: Blob[] = []
    const recorder = new MediaRecorder(stream, mime === '' ? undefined : { mimeType: mime })
    // the level: read from the microphone's own stream, never sent to the speakers
    let audio: AudioContext | null = null
    let analyser: AnalyserNode | null = null
    try {
      audio = new AudioContext()
      analyser = audio.createAnalyser()
      analyser.fftSize = 512
      audio.createMediaStreamSource(stream).connect(analyser)
    } catch {
      audio = null
      analyser = null
    }
    const samples = analyser ? new Uint8Array(analyser.fftSize) : null
    const started = Date.now()
    const state = { recorder, stream, audio, raf: 0, timer: null as ReturnType<typeof setInterval> | null, started }
    live.current = state
    const meter = (): void => {
      if (live.current !== state) return
      if (analyser && samples) {
        analyser.getByteTimeDomainData(samples)
        setLevel(levelOf(samples))
      }
      state.raf = requestAnimationFrame(meter)
    }
    state.raf = requestAnimationFrame(meter)
    state.timer = setInterval(() => {
      const s = Math.floor((Date.now() - started) / 1000)
      setSeconds(s)
      if (s >= VOICE_MAX_SECONDS) stop()
    }, 200)
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data)
    }
    recorder.onstop = () => {
      const took = Math.max(1, Math.round((Date.now() - started) / 1000))
      release()
      setLevel(0)
      const blob = new Blob(chunks, { type: (recorder.mimeType || mime || 'audio/webm').split(';')[0] })
      if (blob.size === 0) {
        setPhase('idle')
        return setError(t('ma.voice.err.empty'))
      }
      const url = URL.createObjectURL(blob)
      takeUrl.current = url
      setTake({ blob, url, seconds: Math.min(VOICE_MAX_SECONDS, took) })
      setPhase('recorded')
    }
    setSeconds(0)
    setPhase('recording')
    recorder.start()
  }

  const send = async (): Promise<void> => {
    if (!take) return
    setError(null)
    setPhase('sending')
    try {
      const res = await fetch(voiceApi(slug, take.seconds), { method: 'POST', headers: { 'Content-Type': take.blob.type }, body: take.blob })
      const body = (await res.json()) as Done
      if (!body.ok) {
        setError(refusalText(t, body.code, body.detail))
        setPhase('recorded')
      } else {
        drop()
        setPhase('idle')
        setNote(t('ma.voice.rec.sentOk'))
      }
    } catch {
      setError(refusalText(t, 'generic', 'network'))
      setPhase('recorded')
    } finally {
      router.refresh()
    }
  }

  return (
    <div className="grid gap-2" data-testid="mesaj-voice-recorder" data-phase={phase}>
      <h4 className="ds-subtitle font-semibold">{t('ma.voice.rec.title')}</h4>
      <p className="ds-body" data-testid="mesaj-voice-demo-note">{t('ma.voice.demoNote')}</p>
      <p className="ds-body">{t('ma.voice.rec.hint')}</p>
      {voice ? (
        <div className="grid gap-1.5" data-testid="mesaj-voice-sent">
          <p className="ds-body">{t('ma.voice.rec.sent', { date: formatDate(lang, voice.recorded_at), time: formatTime(lang, voice.recorded_at), seconds: voice.seconds })}</p>
          <audio className="ds-mesaj-audio" controls preload="none" src={`${voiceApi(slug)}&v=${encodeURIComponent(voice.recorded_at)}`} aria-label={t('ma.voice.rec.saved.listen')} data-testid="mesaj-voice-saved-audio" />
        </div>
      ) : (
        <p className="ds-body" data-testid="mesaj-voice-none">{t('ma.voice.rec.none')}</p>
      )}

      {phase === 'recording' && (
        <div className="ds-mesaj-meter" role="status" data-testid="mesaj-voice-live">
          <span className="ds-mesaj-meter-bar" role="meter" aria-label={t('ma.voice.rec.level')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(level * 100)}>
            <i style={{ transform: `scaleX(${Math.max(0.02, level)})` }} />
          </span>
          <span className="ds-num">{t('ma.voice.rec.live', { seconds, max: VOICE_MAX_SECONDS })}</span>
        </div>
      )}

      {take && phase !== 'recording' && (
        <div className="grid gap-1.5" data-testid="mesaj-voice-take">
          <p className="ds-body ds-num">{t('ma.voice.rec.done', { seconds: take.seconds })}</p>
          <audio className="ds-mesaj-audio" controls src={take.url} aria-label={t('ma.voice.rec.listen')} data-testid="mesaj-voice-take-audio" />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {phase === 'recording' ? (
          <Button variant="secondary" onClick={stop} data-testid="mesaj-voice-stop">{t('ma.voice.rec.stop')}</Button>
        ) : (
          <Button variant={take ? 'secondary' : 'primary'} disabled={phase === 'sending'} onClick={() => void start()} data-testid="mesaj-voice-start">{t(take ? 'ma.voice.rec.again' : 'ma.voice.rec.start')}</Button>
        )}
        {take && phase !== 'recording' && (
          <Button disabled={!consent || phase === 'sending'} onClick={() => void send()} data-testid="mesaj-voice-send">{phase === 'sending' ? t('ma.voice.rec.sending') : t('ma.voice.rec.send')}</Button>
        )}
      </div>
      {!consent && <p className="ds-body">{t('ma.voice.rec.needConsent')}</p>}
      {error && <p role="alert" className="ds-subtitle !text-scarlet-ink" data-testid="mesaj-voice-error">{error}</p>}
      {note && <p role="status" className="ds-subtitle" data-testid="mesaj-voice-note">{note}</p>}
    </div>
  )
}
