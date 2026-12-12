'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { clockText } from '../../domain/control/curves'
import { DEFAULT_SPEED, isSpeed, NOW_SNAP_MS, parseCursor, type Speed } from '../../domain/control/cursor-shared'
import type { DayView, Replay } from '../../domain/control/day'
import type { ControlView } from '../../domain/control/view'
import { fetchControl, fetchDay, fetchReplay } from '../../lib/control-client'
import { applyFrame, frameAt } from './frames'
import type { ControlLive } from './use-control'

const MIN = 60_000
// Festival days start at noon.
const peakAt = (day: DayView) => Date.parse(day.start) + (21 * 60 + 45 - 12 * 60) * MIN

/** How often the committed cursor (the one the whole room follows) changes while a finger moves or a film plays: eight times a second. */
const COMMIT_MS = 125
/** A full view of the instant is asked for this long after the cursor stops, and at most this often while it is playing. */
const SETTLE_MS = 140
const PLAYING_FETCH_MS = 1200
/** The day (frames, sets, issues) is read again this often while the screen is open. It is one read, not one per frame. */
const DAY_REFRESH_MS = 30_000
/** A replay plays at this speed (30 to 60 times): the shorter the issue, the slower. */
const replaySpeed = (spanMs: number): number => (spanMs <= 40 * MIN ? 30 : 60)
/** After a film reaches its end it stays there this long, then goes back to the present. */
const REPLAY_HOLD_MS = 1600

export interface ReplayState {
  data: Replay
  /** The speed of the film (30 or 60). */
  speed: number
  finished: boolean
}

export interface TimeCursor {
  /** The instant looked at (ms), or null for „acum”. The one the room follows, a few times a second. */
  cursor: number | null
  playing: boolean
  speed: Speed
  /** The view to draw: the live poll at „acum”, otherwise the view of the instant with the day's frames over it. */
  view: ControlView
  /** The day: sets, issues, frames. Null until the first read arrives. */
  day: DayView | null
  /** Milliseconds to add to this browser's clock to get the moment the view is about (walking people follow the cursor, not the real time). */
  skewMs: number
  /** A full view of the instant is on its way. */
  loading: boolean
  /** The time of the demo clock at the cursor, `HH:MM`. */
  clock: string
  /** The real „acum” in server time (ms), kept moving between polls. */
  nowMs(): number
  replay: ReplayState | null
  /** Moves the cursor right away (the finger): the room follows within a beat. `null` is „acum”. */
  seek(ms: number | null): void
  /**
   * Where the cursor is at this very moment, even before the room has drawn it: a page opened on an address with `?t=` has the cursor in the address
   * a beat before it is in `cursor` (a busy browser can take seconds), and whatever asks „where is the screen” (QM) must not be told „acum” in that beat.
   */
  cursorNow(): number | null
  play(): void
  pause(): void
  setSpeed(s: Speed): void
  backToNow(): void
  startReplay(key: string): Promise<boolean>
  stopReplay(): void
  /** Reads the day again (after an action). */
  refreshDay(): void
}

/** Where the cursor is: what was set by hand or by QM when something was, else what the address says (it is read once, a beat after the page is up). */
export const cursorOf = (touched: boolean, exact: number | null, fromUrl: number | null): number | null => (touched ? exact : fromUrl)

const readUrl = (now: number): { t: number | null; speed: Speed } => {
  const q = new URLSearchParams(window.location.search)
  const t = parseCursor(q.get('t'), new Date(now))
  const v = Number(q.get('viteza'))
  return { t: t ? t.getTime() : null, speed: isSpeed(v) ? v : DEFAULT_SPEED }
}

/**
 * The time cursor of Event Control. Pure view state: it lives in the address (`?t=` and `?viteza=`) and in this hook, it never writes to the store
 * and never moves the demo clock other people see. What it asks the server for is only reads:
 *  - once per half minute, the whole day (`scena_controlDay`): the numbers of every few minutes, the sets, the issues. While the cursor moves,
 *    the map and the top bar follow it by interpolating those frames in the browser, so nothing is asked for per frame;
 *  - a moment after the cursor stops (or once a second and a bit while a film plays), the full view of that instant (`scena_control(at)`), for
 *    the lists, the chain of each issue, the programme and the walking people.
 * With the live source there are no frames (the future does not exist and the past is read from stored aggregates one instant at a time), so
 * only the second kind of read happens, a moment after the cursor stops.
 */
export function useTimeCursor(live: ControlLive, zone: string | null, nameOf: (id: string) => string, onFocusPlace: (id: string) => void, demo = false): TimeCursor {
  const [cursor, setCursorOnly] = useState<number | null>(null)
  const [skewAt, setSkewAt] = useState(0)
  const [speed, setSpeedState] = useState<Speed>(DEFAULT_SPEED)
  const [playing, setPlaying] = useState(false)
  const [day, setDay] = useState<DayView | null>(null)
  const [detail, setDetail] = useState<{ view: ControlView; at: number } | null>(null)
  const [loading, setLoading] = useState(false)
  const [replay, setReplay] = useState<ReplayState | null>(null)
  /** The committed cursor, and the difference between it and this browser's clock at that moment (so walking people follow the cursor). */
  const setCursor = useCallback((value: number | null) => {
    setCursorOnly(value)
    setSkewAt(value === null ? 0 : value - Date.now())
  }, [])
  const exact = useRef<number | null>(null)
  const touched = useRef(false)
  const sent = useRef<number | null>(null)
  const commitTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const lastCommit = useRef(0)
  const speedRef = useRef<number>(DEFAULT_SPEED)
  const replayRef = useRef<ReplayState | null>(null)
  const dayRef = useRef<DayView | null>(null)
  const liveRef = useRef(live)
  const focusRef = useRef(onFocusPlace)
  const zoneRef = useRef(zone)
  useEffect(() => {
    liveRef.current = live
    focusRef.current = onFocusPlace
    zoneRef.current = zone
    dayRef.current = day
    replayRef.current = replay
  })

  /** The real „acum” on the server's clock, moving between polls. */
  const nowMs = useCallback((): number => Date.now() + liveRef.current.skewMs, [])

  // the cursor in the address: written a moment after it stops, read once on arrival
  const urlTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const writeUrl = useCallback((value: number | null, s: Speed) => {
    clearTimeout(urlTimer.current)
    urlTimer.current = setTimeout(() => {
      const q = new URLSearchParams(window.location.search)
      if (value === null) {
        q.delete('t')
        q.delete('viteza')
      } else {
        q.set('t', new Date(value).toISOString())
        q.set('viteza', String(s))
      }
      const text = q.toString()
      const next = `${window.location.pathname}${text ? `?${text}` : ''}`
      if (next !== window.location.pathname + window.location.search) window.history.replaceState(window.history.state, '', next)
    }, 300)
  }, [])

  /** Sets the cursor: the exact value at once, the committed one (what the room follows) at most eight times a second. */
  const seek = useCallback(
    (ms: number | null, advancing = false) => {
      const snapped = !advancing && ms !== null && Math.abs(ms - (Date.now() + liveRef.current.skewMs)) <= NOW_SNAP_MS ? null : ms
      exact.current = snapped
      touched.current = true
      const flush = () => {
        lastCommit.current = Date.now()
        setCursor(exact.current)
        writeUrl(exact.current, speedRef.current as Speed)
        if (exact.current === null) {
          setPlaying(false)
          setDetail(null)
          liveRef.current.refresh()
        }
      }
      clearTimeout(commitTimer.current)
      const wait = COMMIT_MS - (Date.now() - lastCommit.current)
      if (wait <= 0 || snapped === null) flush()
      else commitTimer.current = setTimeout(flush, wait)
    },
    [writeUrl, setCursor],
  )

  // arriving on an address with a cursor in it
  useEffect(() => {
    const u = readUrl(Date.now() + liveRef.current.skewMs)
    speedRef.current = u.speed
    // the address is outside React: this is its one reading, once, after the page is up
    setSpeedState(u.speed)
    if (u.t !== null) seek(u.t)
  }, [seek])

  // the day, once and then every half minute (one read)
  const started = useRef(false)
  const loadDay = useCallback(() => {
    void fetchDay().then((d) => {
      if (!d) return
      setDay(d)
      // Wait for bounds before playing. Never override an explicit time or a manual action.
      if (started.current) return
      started.current = true
      if (!demo || d.source !== 'simulator' || liveRef.current.view.data.source !== 'simulator' || touched.current || replayRef.current) return
      const params = new URLSearchParams(location.search)
      if (params.has('t') || params.has('viteza')) return
      dayRef.current = d
      speedRef.current = 60
      setSpeedState(60)
      exact.current = peakAt(d)
      setPlaying(true)
    })
  }, [demo])
  useEffect(() => {
    loadDay()
    const id = setInterval(() => {
      if (!document.hidden) loadDay()
    }, DAY_REFRESH_MS)
    return () => clearInterval(id)
  }, [loadDay])

  // the full view of the instant, a moment after the cursor stops (and once a second and a bit while it plays)
  const seq = useRef(0)
  const lastFetch = useRef(0)
  useEffect(() => {
    if (cursor === null) return
    const wait = playing ? Math.max(0, PLAYING_FETCH_MS - (Date.now() - lastFetch.current)) : SETTLE_MS
    const id = setTimeout(() => {
      const mine = ++seq.current
      lastFetch.current = Date.now()
      sent.current = cursor
      setLoading(true)
      void fetchControl(null, zoneRef.current, new Date(cursor).toISOString()).then((v) => {
        if (mine !== seq.current) return
        setLoading(false)
        if (v) setDetail({ view: v, at: cursor })
      })
    }, wait)
    return () => clearTimeout(id)
  }, [cursor, playing, zone])

  // playing: the cursor advances by the real time that passed, times the speed; it stops at the end of what exists
  useEffect(() => {
    if (!playing) return
    let last = performance.now()
    const id = setInterval(() => {
      const t = performance.now()
      const dt = t - last
      last = t
      const from = exact.current ?? nowMs()
      const next = from + dt * speedRef.current
      const d = dayRef.current
      const limit = replayRef.current ? Date.parse(replayRef.current.data.to) : d ? (d.source === 'live' ? nowMs() : Date.parse(d.end) - MIN) : nowMs()
      if (next >= limit && demo && d?.source === 'simulator' && !replayRef.current && speedRef.current === 60) {
        seek(peakAt(d), true)
        return
      }
      if (next >= limit) {
        setPlaying(false)
        if (replayRef.current) {
          exact.current = limit
          setCursor(limit)
          setReplay((r) => (r ? { ...r, finished: true } : r))
        } else seek(d?.source === 'live' ? null : limit)
        return
      }
      seek(next, true)
    }, 50)
    return () => clearInterval(id)
  }, [playing, seek, nowMs, setCursor, demo])

  // a film that reached its end stays a moment, then the screen goes back to the present
  useEffect(() => {
    if (!replay?.finished) return
    const id = setTimeout(() => {
      setReplay(null)
      seek(null)
    }, REPLAY_HOLD_MS)
    return () => clearTimeout(id)
  }, [replay?.finished, seek])

  const setSpeed = useCallback(
    (s: Speed) => {
      started.current = true
      speedRef.current = s
      setSpeedState(s)
      if (exact.current !== null) writeUrl(exact.current, s)
    },
    [writeUrl],
  )
  const play = useCallback(() => {
    if (replayRef.current?.finished) return
    setPlaying(true)
  }, [])
  const pause = useCallback(() => setPlaying(false), [])
  const backToNow = useCallback(() => {
    setPlaying(false)
    setReplay(null)
    seek(null)
  }, [seek])
  const stopReplay = backToNow

  const startReplay = useCallback(
    async (key: string): Promise<boolean> => {
      const data = await fetchReplay(key)
      if (!data) return false
      const from = Date.parse(data.from)
      const span = Date.parse(data.to) - from
      const s = replaySpeed(span)
      speedRef.current = s
      setReplay({ data, speed: s, finished: false })
      exact.current = from
      clearTimeout(commitTimer.current)
      lastCommit.current = Date.now()
      setCursor(from)
      writeUrl(null, speedRef.current as Speed)
      focusRef.current(data.work_point_id)
      setPlaying(true)
      return true
    },
    [writeUrl, setCursor],
  )

  // the view to draw
  const view = useMemo<ControlView>(() => {
    if (cursor === null) return live.view
    const base = detail?.view ?? live.view
    const iso = new Date(cursor).toISOString()
    const nowAt = Date.parse(base.cursor.now)
    const mode = Math.abs(cursor - nowAt) <= NOW_SNAP_MS ? 'now' : cursor < nowAt ? 'past' : 'future'
    const ctl = new Date(cursor + base.offset_min * MIN)
    const clock = clockText(ctl.getUTCHours() * 60 + ctl.getUTCMinutes())
    let out: ControlView = { ...base, at: iso, clock, cursor: { ...base.cursor, at: iso, mode, clock, can_act: false } }
    const frames = day?.frames
    if (frames) {
      const v = frameAt(frames, cursor)
      if (v) out = applyFrame(out, frames, v, nameOf)
    }
    return out
  }, [cursor, detail, live.view, day, nameOf])

  const skewMs = cursor === null ? live.skewMs : skewAt
  const clock = view.clock

  const cursorNow = useCallback((): number | null => cursorOf(touched.current, exact.current, touched.current ? null : readUrl(Date.now() + liveRef.current.skewMs).t), [])
  return { cursor, playing, speed, view, day, skewMs, loading, clock, nowMs, replay, seek, cursorNow, play, pause, setSpeed, backToNow, startReplay, stopReplay, refreshDay: loadDay }
}
