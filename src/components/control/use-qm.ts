'use client'

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { IDLE, LISTEN, nextListen, type ListenState } from '../../domain/qm/listen'
import { MAX_AUDIO_BYTES, MAX_AUDIO_SECONDS } from '../../domain/qm/limits'
import { speechText, splitForSpeech } from '../../domain/qm/speech'
import { askQm, fetchQmCaps, fetchQmSpeech, transcribeQm, type QmCaps, type QmWire } from '../../lib/qm-client'
import { useT } from '../../lib/i18n/client'
import type { Lang } from '../../lib/i18n/lang'
import { onOfferedSay } from '../prezentare/stage-store'
import { pendingExpiry, type Via } from './qm-lifecycle'

export type QmState = 'idle' | 'listening' | 'thinking' | 'speaking'

export interface Exchange {
  said: string
  reply: QmWire | null
  error: string | null
  /** Seconds of the simulated answers that have arrived so far, by name. */
  arrived: string[]
  /** This exchange answered the „Confirmi?” of the one before it: how (a button, or other words) and whether its token was already past its expiry. */
  via?: Via | null
}

interface RecognitionLike {
  lang: string
  interimResults: boolean
  continuous: boolean
  maxAlternatives: number
  start(): void
  stop(): void
  abort(): void
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null
  onerror: ((e: { error?: string }) => void) | null
  onend: (() => void) | null
}
type RecognitionCtor = new () => RecognitionLike

const recognitionCtor = (): RecognitionCtor | null => {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

const MUTE_KEY = 'qm.mute'
const MUTE_EVENT = 'qm-mute-changed'
/** Kept here too, for a browser that blocks storage: the choice then lasts until the page is closed. */
let memoryMute = false
const readMute = (): boolean => {
  try {
    const v = window.localStorage.getItem(MUTE_KEY)
    return v === null ? memoryMute : v === '1'
  } catch {
    return memoryMute
  }
}
const subscribeMute = (cb: () => void): (() => void) => {
  window.addEventListener(MUTE_EVENT, cb)
  window.addEventListener('storage', cb)
  return () => {
    window.removeEventListener(MUTE_EVENT, cb)
    window.removeEventListener('storage', cb)
  }
}
const noSubscribe = (): (() => void) => () => undefined
/** The language the browser listens and speaks in: Romanian, or English when the screen is in English. */
const SPEECH_LANG: Record<Lang, string> = { ro: 'ro-RO', en: 'en-GB' }

/** The browser voice for a language: an exact match of the region, else any voice of the language (English: British first, then American, then any English); never a voice of another language. */
export function pickBrowserVoice<V extends { lang: string }>(voices: V[], lang: Lang): V | undefined {
  const wanted = SPEECH_LANG[lang].toLowerCase()
  return voices.find((v) => v.lang.toLowerCase() === wanted) ?? (lang === 'en' ? voices.find((v) => v.lang.toLowerCase() === 'en-us') : undefined) ?? voices.find((v) => v.lang.toLowerCase().startsWith(lang))
}
const micKind = (): 'recognition' | 'recording' | 'none' => (recognitionCtor() ? 'recognition' : typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia ? 'recording' : 'none')

/**
 * The token the greeting is spoken under, or null when it must not be said at all. The greeting arrives with the capabilities, which can come after the person
 * has already asked something: it must then neither be said nor take the place of the question's token (a changed token drops the answer that is on its way).
 */
export function greetingToken(run: number): number | null {
  return run === 0 ? 0 : null
}

export interface QmApi {
  state: QmState
  exchange: Exchange | null
  history: { role: 'user' | 'assistant'; text: string }[]
  caps: QmCaps | null
  /** Which voice actually spoke last: the service's or the browser's. */
  voiceUsed: 'elevenlabs' | 'browser'
  /** Which brain answered last (null before the first answer: the configured one is in `caps`). */
  brainUsed: 'claude' | 'local' | null
  muted: boolean
  setMuted(on: boolean): void
  /** What QM said when its window was first opened on this page (null until then, and never again after). */
  greeting: string | null
  /** Says the greeting, once per page load; a later call, a muted voice or a new question does nothing more. */
  greet(): void
  pending: { token: string; prompt: string } | null
  /** `recognition`: the browser listens; `recording`: it records and the server listens; `none`: only the text field. */
  mic: 'recognition' | 'recording' | 'none'
  /** The voice service failed and the browser's voice read the answer: the window says so, in words. */
  voiceFallback: boolean
  /** While listening: how long and how loud, for the timer and the bar. */
  listen: { seconds: number; level: number } | null
  /** How many sentences relayed from the pitch remote were submitted on this page (0 anywhere but on the stage screen). */
  relayed: number
  ask(text: string): void
  /** QM says something nobody asked for: a report that arrived (a team closed an incident). The text is shown as an answer; `aloud` reads it through the same voice path as any answer. */
  announce(text: string, aloud: boolean): void
  answer(yes: boolean): void
  hold(): void
  release(): void
  stopSpeaking(): void
}

/**
 * QM in the browser: it asks the server, speaks the answer (the voice service when there is one, else the browser's own voice), listens
 * (the browser's recognition when there is one, else a short recording sent to the server) and tells the map what it named.
 * Nothing here decides anything: every word and every action comes from `/api/qm/ask`.
 */
/** What QM needs to know about the time cursor: where it is (an ISO instant, or null for „acum”) and how to move it when QM says so. */
export interface QmTime {
  viewAt: string | null
  /** The same, read at the moment of asking (the address may hold a cursor the room has not drawn yet). */
  viewAtNow?(): string | null
  onCursor(at: string | null): void
  /** The server's clock as this screen last heard it (ms since epoch): a confirmation's expiry is compared with it. */
  serverNow?(): number
}

export function useQm(onFocus: (id: string) => void, time?: QmTime): QmApi {
  const { lang, t } = useT()
  const langRef = useRef(lang)
  /** The language QM replies and speaks in (the owner's setting, English by default): not the site's language. */
  const replyLangRef = useRef<Lang>('en')
  const tRef = useRef(t)
  useEffect(() => {
    langRef.current = lang
    tRef.current = t
  }, [lang, t])
  const [state, setState] = useState<QmState>('idle')
  const [exchange, setExchange] = useState<Exchange | null>(null)
  const [history, setHistory] = useState<QmApi['history']>([])
  const [caps, setCaps] = useState<QmCaps | null>(null)
  const [voiceUsed, setVoiceUsed] = useState<'elevenlabs' | 'browser'>('browser')
  const [brainUsed, setBrainUsed] = useState<'claude' | 'local' | null>(null)
  // the choice is the browser's: read after hydration (the server's answer is „not muted”), and kept if storage is blocked
  const muted = useSyncExternalStore(subscribeMute, readMute, () => false)
  const [pending, setPending] = useState<QmApi['pending']>(null)
  const [voiceFallback, setVoiceFallback] = useState(false)
  const [listen, setListen] = useState<QmApi['listen']>(null)
  const listenRef = useRef<{ state: ListenState; timer: ReturnType<typeof setInterval>; pressAt: number; stop(submit: boolean): void } | null>(null)
  const mic = useSyncExternalStore(noSubscribe, micKind, () => 'none' as const)

  const audio = useRef<HTMLAudioElement | null>(null)
  const audioUrl = useRef<string | null>(null)
  const recognition = useRef<RecognitionLike | null>(null)
  const recorder = useRef<{ rec: MediaRecorder; chunks: Blob[]; started: number; stream: MediaStream; timer: ReturnType<typeof setTimeout> } | null>(null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const run = useRef(0)
  const request = useRef(0)
  const mutedRef = useRef(false)
  const greeted = useRef(false)
  const [greeting, setGreeting] = useState<string | null>(null)
  const capsRef = useRef<QmCaps | null>(null)
  const pendingRef = useRef<QmApi['pending']>(null)
  const historyRef = useRef<QmApi['history']>([])
  const focusRef = useRef(onFocus)
  const timeRef = useRef(time)
  useEffect(() => {
    timeRef.current = time
  }, [time])
  useEffect(() => {
    mutedRef.current = muted
  }, [muted])
  useEffect(() => {
    focusRef.current = onFocus
  }, [onFocus])

  useEffect(() => {
    let alive = true
    void fetchQmCaps().then((c) => {
      if (!alive || !c) return
      capsRef.current = c
      replyLangRef.current = c.lang === 'ro' ? 'ro' : 'en'
      setCaps(c)
      setVoiceUsed(c.voice)
    })
    const pending = timers.current
    return () => {
      alive = false
      pending.forEach(clearTimeout)
    }
  }, [])

  const clearAudio = useCallback(() => {
    if (audio.current) {
      audio.current.onended = null
      audio.current.onerror = null
      audio.current.pause()
      audio.current = null
    }
    if (audioUrl.current) {
      URL.revokeObjectURL(audioUrl.current)
      audioUrl.current = null
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel()
  }, [])

  const stopSpeaking = useCallback(() => {
    run.current++
    clearAudio()
    setState((s) => (s === 'speaking' ? 'idle' : s))
  }, [clearAudio])

  /** The browser's own voice reads every piece, one after the other (the browser queues them without gaps); done when the last one ends. */
  const speakWithBrowser = useCallback((pieces: string[], token: number) => {
    if (!('speechSynthesis' in window) || pieces.length === 0) return setState('idle')
    const wanted = SPEECH_LANG[replyLangRef.current]
    const voices = window.speechSynthesis.getVoices()
    const voice = pickBrowserVoice(voices, replyLangRef.current)
    setVoiceUsed('browser')
    setState('speaking')
    pieces.forEach((piece, i) => {
      const u = new SpeechSynthesisUtterance(piece)
      u.lang = wanted
      if (voice) u.voice = voice
      u.onend = u.onerror = () => {
        if (run.current === token && i === pieces.length - 1) setState('idle')
      }
      window.speechSynthesis.speak(u)
    })
  }, [])

  /** One piece of the answer from the voice service, played to its end. Resolves false when the service fails or playing is stopped. */
  const playPiece = useCallback(
    (blob: Blob, token: number): Promise<boolean> =>
      new Promise((resolve) => {
        const url = URL.createObjectURL(blob)
        const el = new Audio(url)
        audio.current = el
        audioUrl.current = url
        const done = (ok: boolean): void => {
          el.onended = el.onerror = null
          URL.revokeObjectURL(url)
          if (audioUrl.current === url) audioUrl.current = null
          resolve(ok && run.current === token)
        }
        el.onended = () => done(true)
        el.onerror = () => done(false)
        el.play().catch(() => done(false))
      }),
    [],
  )

  const speak = useCallback(
    async (text: string, token: number, spoken?: string) => {
      // the whole answer is read: the spoken copy the server made (numbers, units and codes in words), cut into sentences and played in order; a new question or „Mut” stops it at once (`run`)
      const pieces = splitForSpeech(spoken ?? speechText(text, replyLangRef.current))
      if (mutedRef.current || pieces.length === 0) return setState('idle')
      setState('speaking')
      setVoiceFallback(false)
      if (capsRef.current?.voice === 'elevenlabs') {
        // the next piece is fetched while the current one plays, so there is no gap between them
        let next: Promise<Blob | null> = fetchQmSpeech(pieces[0])
        for (let i = 0; i < pieces.length; i++) {
          const blob = await next
          if (run.current !== token) return
          if (i + 1 < pieces.length) next = fetchQmSpeech(pieces[i + 1])
          if (!blob) {
            // the service failed: the rest is read by the browser, and the screen says so
            setVoiceFallback(true)
            return speakWithBrowser(pieces.slice(i), token)
          }
          setVoiceUsed('elevenlabs')
          const played = await playPiece(blob, token)
          if (run.current !== token) return
          if (!played) {
            setVoiceFallback(true)
            return speakWithBrowser(pieces.slice(i), token)
          }
        }
        clearAudio()
        return setState('idle')
      }
      if (run.current === token) speakWithBrowser(pieces, token)
    },
    [clearAudio, playPiece, speakWithBrowser],
  )

  const send = useCallback(
    async (text: string, answer: Via['answer'] = 'other') => {
      const said = text.trim()
      if (said === '') return
      // the question before this one waited for „Da”: this turn answers it, and the screen keeps how (its state line reads it)
      const held = pendingRef.current
      const exp = held ? pendingExpiry(held.token) : null
      const via: Via | null = held ? { answer, expired: exp !== null && (timeRef.current?.serverNow?.() ?? Date.now()) > exp } : null
      const turn = ++request.current
      const token = ++run.current
      clearAudio()
      timers.current.forEach(clearTimeout)
      timers.current = []
      setState('thinking')
      setExchange({ said, reply: null, error: null, arrived: [], via })
      const res = await askQm({ text: said, pending: pendingRef.current?.token ?? null, history: historyRef.current.slice(-6), view_at: timeRef.current?.viewAtNow ? timeRef.current.viewAtNow() : (timeRef.current?.viewAt ?? null) }, langRef.current)
      if (request.current !== turn) return
      if (!res.ok) {
        setPending(null)
        pendingRef.current = null
        setExchange({ said, reply: null, error: res.error, arrived: [], via })
        return setState('idle')
      }
      const r = res.reply
      setPending(r.pending)
      pendingRef.current = r.pending
      historyRef.current = [...historyRef.current, { role: 'user' as const, text: said }, { role: 'assistant' as const, text: r.text }].slice(-8)
      setHistory(historyRef.current)
      setExchange({ said, reply: r, error: null, arrived: [], via })
      setBrainUsed(r.brain)
      if (r.cursor) timeRef.current?.onCursor(r.cursor.at)
      if (r.focus) focusRef.current(r.focus)
      // the simulated answers of the people who were sent appear when they would have answered
      for (const x of r.replies) {
        timers.current.push(setTimeout(() => setExchange((e) => (e && e.reply === r ? { ...e, arrived: [...e.arrived, x.name] } : e)), x.seconds * 1000))
      }
      replyLangRef.current = r.lang === 'ro' ? 'ro' : 'en'
      if (run.current === token) void speak(r.text, token, r.spoken)
      else setState((s) => s === 'thinking' ? 'idle' : s)
    },
    [clearAudio, speak],
  )

  const announce = useCallback(
    (text: string, aloud: boolean) => {
      const said = text.trim()
      if (said === '') return
      const token = ++run.current
      clearAudio()
      timers.current.forEach(clearTimeout)
      timers.current = []
      const lang = replyLangRef.current
      const reply: QmWire = { text: said, focus: null, pending: null, brain: 'local', did: [], replies: [], model_calls: 0, cursor: null, camera: null, meta: { tools: [], outcomes: ['answered'], reason: null, personal: false }, voice: capsRef.current?.voice ?? 'browser', lang }
      historyRef.current = [...historyRef.current, { role: 'assistant' as const, text: said }].slice(-8)
      setHistory(historyRef.current)
      setExchange({ said: '', reply, error: null, arrived: [] })
      if (aloud) void speak(said, token)
      else setState('idle')
    },
    [clearAudio, speak],
  )

  // the pitch remote: a sentence relayed from the owner's phone is submitted here exactly as if it had been typed on this screen (only the stage screen is ever offered one)
  const [relayed, setRelayed] = useState(0)
  useEffect(
    () =>
      onOfferedSay((text) => {
        setRelayed((n) => n + 1)
        void send(text)
      }),
    [send],
  )

  const stopRecorder = useCallback((submit: boolean) => {
    const r = recorder.current
    if (!r) return
    recorder.current = null
    clearTimeout(r.timer)
    const seconds = (performance.now() - r.started) / 1000
    r.rec.onstop = () => {
      r.stream.getTracks().forEach((t) => t.stop())
      const blob = new Blob(r.chunks, { type: r.rec.mimeType || 'audio/webm' })
      if (!submit || seconds < 0.4) return setState('idle')
      if (blob.size > MAX_AUDIO_BYTES) {
        setExchange({ said: '', reply: null, error: tRef.current('qm.err.tooBig'), arrived: [] })
        return setState('idle')
      }
      setState('thinking')
      void transcribeQm(blob, Math.min(seconds, MAX_AUDIO_SECONDS)).then((text) => {
        if (text) void send(text)
        else {
          setExchange({ said: '', reply: null, error: tRef.current('qm.err.notUnderstood'), arrived: [] })
          setState('idle')
        }
      })
    }
    if (r.rec.state !== 'inactive') r.rec.stop()
  }, [send])

  /** Ends the listening in progress. `submit` sends what was heard; the recording or the recognition is closed either way. */
  const endListening = useCallback((submit: boolean) => {
    const l = listenRef.current
    if (!l) return
    listenRef.current = null
    clearInterval(l.timer)
    setListen(null)
    l.stop(submit)
  }, [])

  /** Starts the clock of a listening: every 150 ms the state machine is told the time and the level; it says when to stop. */
  const startClock = useCallback(
    (level: () => number, stop: (submit: boolean) => void) => {
      const started = performance.now()
      let state = nextListen(IDLE, { type: 'start' })
      const timer = setInterval(() => {
        const l = listenRef.current
        if (!l) return
        const lv = level()
        state = nextListen(l.state, { type: 'tick', at: performance.now() - started, level: lv })
        l.state = state
        setListen({ seconds: Math.floor(state.elapsed / 1000), level: Math.min(1, lv * 4) })
        if (state.phase === 'done') endListening(true)
      }, 150)
      listenRef.current = { state, timer, pressAt: performance.now(), stop }
      setListen({ seconds: 0, level: 0 })
    },
    [endListening],
  )

  const hold = useCallback(() => {
    if (state === 'thinking') return
    stopSpeaking()
    // a second press while listening is a tap on „stop”: what was said is sent
    if (listenRef.current) return endListening(true)
    const Ctor = recognitionCtor()
    if (Ctor) {
      const rec = new Ctor()
      rec.lang = SPEECH_LANG[langRef.current]
      rec.interimResults = true
      // continuous: the browser no longer ends at its first pause; the silence rule of `listen.ts` does
      rec.continuous = true
      rec.maxAlternatives = 1
      let finalText = ''
      let lastResult = 0
      let submit = true
      rec.onresult = (e) => {
        let text = ''
        for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript
        finalText = text
        lastResult = performance.now()
        setExchange({ said: text, reply: null, error: null, arrived: [] })
      }
      rec.onerror = (e) => {
        if (e.error && e.error !== 'no-speech' && e.error !== 'aborted') setExchange({ said: '', reply: null, error: tRef.current(e.error === 'not-allowed' ? 'qm.err.noMic' : 'qm.err.listen'), arrived: [] })
      }
      rec.onend = () => {
        if (recognition.current !== rec) return
        recognition.current = null
        const shouldSubmit = submit
        if (listenRef.current) endListening(false)
        if (shouldSubmit && finalText.trim() !== '') void send(finalText)
        else setState((s) => (s === 'listening' ? 'idle' : s))
      }
      recognition.current = rec
      setState('listening')
      try {
        rec.start()
        startClock(
          () => (performance.now() - lastResult < 500 ? 1 : 0),
          (sub) => {
            submit = sub
            if (recognition.current === rec) rec.stop()
          },
        )
      } catch {
        recognition.current = null
        setState('idle')
      }
      return
    }
    if (typeof MediaRecorder !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      setState('listening')
      void navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((stream) => {
          if (recorder.current) return stream.getTracks().forEach((t) => t.stop())
          const rec = new MediaRecorder(stream, { audioBitsPerSecond: LISTEN.bits_per_second })
          const chunks: Blob[] = []
          rec.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data)
          // the level of the microphone, for the silence rule and for the bar the person sees
          const ctx = new AudioContext()
          const analyser = ctx.createAnalyser()
          analyser.fftSize = 512
          ctx.createMediaStreamSource(stream).connect(analyser)
          const buf = new Uint8Array(analyser.fftSize)
          const level = (): number => {
            analyser.getByteTimeDomainData(buf)
            let sum = 0
            for (const v of buf) sum += ((v - 128) / 128) ** 2
            return Math.sqrt(sum / buf.length)
          }
          const started = performance.now()
          recorder.current = { rec, chunks, started, stream, timer: setTimeout(() => undefined, 0) }
          rec.start()
          startClock(level, (submit) => {
            void ctx.close()
            stopRecorder(submit)
          })
        })
        .catch(() => {
          setExchange({ said: '', reply: null, error: tRef.current('qm.err.noMic'), arrived: [] })
          setState('idle')
        })
    }
  }, [endListening, send, startClock, state, stopRecorder, stopSpeaking])

  const release = useCallback(() => {
    const l = listenRef.current
    if (!l) return setState((s) => (s === 'listening' ? 'idle' : s))
    // a short press was a tap: it goes on listening until silence or the next tap; a long press was push-to-talk and ends here
    const next = nextListen(l.state, { type: 'press_up', held_ms: performance.now() - l.pressAt })
    l.state = next
    if (next.phase === 'done') endListening(true)
  }, [endListening])

  useEffect(
    () => () => {
      request.current++
      run.current++
      recognition.current?.abort()
      if (listenRef.current) endListening(false)
      if (recorder.current) stopRecorder(false)
      clearAudio()
    },
    [clearAudio, endListening, stopRecorder],
  )

  const greet = useCallback(() => {
    const g = capsRef.current?.greeting
    if (greeted.current || !g) return
    greeted.current = true
    // a question was already asked (the window was used before the capabilities arrived): no greeting, and the answer on its way keeps its token
    const token = greetingToken(run.current)
    if (token === null) return
    setGreeting(g.text)
    // muted: the line is shown and nothing is said; any new question or „Mut” stops it like any answer
    if (!mutedRef.current) void speak(g.text, token, g.spoken)
  }, [speak])

  const setMuted = useCallback(
    (on: boolean) => {
      mutedRef.current = on
      memoryMute = on
      try {
        window.localStorage.setItem(MUTE_KEY, on ? '1' : '0')
      } catch {
        // storage can be blocked: the choice then lasts until the page is closed
      }
      window.dispatchEvent(new Event(MUTE_EVENT))
      if (on) stopSpeaking()
    },
    [stopSpeaking],
  )

  return {
    state,
    exchange,
    history,
    caps,
    voiceUsed,
    brainUsed,
    muted,
    setMuted,
    greeting,
    greet,
    pending,
    mic,
    voiceFallback,
    listen,
    relayed,
    announce,
    ask: (t) => void send(t),
    answer: (yes) => void send(t(yes ? 'qm.confirm.yesSaid' : 'qm.confirm.noSaid'), yes ? 'yes' : 'no'),
    hold,
    release,
    stopSpeaking,
  }
}
