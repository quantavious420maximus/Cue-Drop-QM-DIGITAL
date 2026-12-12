'use client'

import './time-cursor.css'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { clockText } from '../../domain/control/curves'
import type { Speed } from '../../domain/control/cursor-shared'
import type { ControlView } from '../../domain/control/view'
import { useFrozenTip } from './frozen'
import { Button } from '../ds/button'
import { Segmented } from '../ds/segmented'
import { Tooltip } from '../ds/tooltip'
import { useReducedMotion } from '../harta3d/env'
import type { TimeCursor } from './use-cursor'
import { useT } from '../../lib/i18n/client'
import { tr } from '../../lib/i18n/glossary-control'

const MIN = 60_000
const HOUR = 60 * MIN
const PAD = 14
/** Lanes of the programme, top to bottom, and the row of the issues under them. */
const LANE_Y = 14
const LANE_GAP = 3
/**
 * The measures of the track. On a short or narrow window the lanes are slim bars (the map keeps the room); on a wide and tall one every set
 * is a chip that carries the name of who plays, one lane per stage.
 */
interface Geo { laneH: number; issueY: number; base: number; h: number; chips: boolean }
const SLIM: Geo = { laneH: 5, issueY: 41, base: 47, h: 58, chips: false }
function geoOf(roomy: boolean, lanes: number): Geo {
  if (!roomy) return SLIM
  const laneH = 13
  const issueY = LANE_Y + Math.max(2, lanes) * (laneH + LANE_GAP) + 1
  return { laneH, issueY, base: issueY + 6, h: issueY + 17, chips: true }
}
const ROOMY = '(min-width: 1024px) and (min-height: 860px)'
const subscribeRoomy = (notify: () => void) => {
  const query = window.matchMedia(ROOMY)
  query.addEventListener('change', notify)
  return () => query.removeEventListener('change', notify)
}
/** The name on a chip, cut to what the chip has room for (about 5.4 px a letter at this size); nothing when there is no room for three letters. */
function chipLabel(name: string, width: number): string | null {
  const room = Math.floor((width - 10) / 5.4)
  if (room < 3) return null
  return name.length <= room ? name : `${name.slice(0, room - 1).trimEnd()}…`
}
const SPEEDS: { id: `${Speed}`; label: string }[] = [
  { id: '1', label: '1×' },
  { id: '10', label: '10×' },
  { id: '60', label: '60×' },
]

const SEV_COLOR = { 1: 'var(--ds-brand)', 2: 'var(--ds-warn)', 3: 'var(--ds-scarlet)' } as const

const hhmm = (ms: number, offsetMin: number): string => {
  const d = new Date(ms + offsetMin * MIN)
  return clockText(d.getUTCHours() * 60 + d.getUTCMinutes())
}

function useWidth(): [React.RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => setW(Math.round(el.getBoundingClientRect().width))
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, w]
}

/** A tick of a few seconds, so „acum” on the track keeps moving while nothing else changes. */
function useTick(everyMs: number): number {
  const [t, setT] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setT((n) => n + 1), everyMs)
    return () => clearInterval(id)
  }, [everyMs])
  return t
}

interface Props {
  detailed?: boolean
  onDetails?(): void
  tc: TimeCursor
  /** The poll of the present: the forecast band right of „acum” is its, whatever the cursor looks at. */
  present: ControlView
  /** The session may not move the cursor into the future (Live), or there is no day yet. */
  onSelectPlace(id: string): void
  /** Only the row (play, speed, the time) is shown; the track is kept but hidden, so it measures itself again when it opens. */
  folded?: boolean
  /** A control the room puts at the end of the row (the fold button). */
  foldSlot?: ReactNode
}

/**
 * The time cursor, under the map: the festival day from 12:00 to 06:00 as one slim track. The sets of the programme are soft bars per stage,
 * the issues of the day are small marks (a click goes to where one began), „acum” is a thin line, and right of it the forecast of the next hour
 * is a lighter band. The playhead is dragged with a finger or a mouse and follows the keys (arrows five minutes, shift and arrows thirty, space
 * plays and pauses, Home goes back to now). Moving it only moves the view: nothing is stored.
 */
export function TimeCursorBar({ detailed = true, onDetails, tc, present, onSelectPlace, folded = false, foldSlot }: Props) {
  const { t, lang } = useT()
  const frozenTip = useFrozenTip()
  const [box, width] = useWidth()
  const reduced = useReducedMotion()
  useTick(5000)
  const day = tc.day
  const live = day?.source === 'live'
  const offsetMin = present.offset_min
  const start = day ? Date.parse(day.start) : Date.parse(present.cursor.start)
  const full = start + 18 * HOUR
  const nowMs = tc.nowMs()
  const limit = live ? nowMs : full - MIN
  const [drag, setDrag] = useState<number | null>(null)
  const shown = drag ?? tc.cursor ?? nowMs
  const off = tc.cursor !== null
  const w = Math.max(200, width)
  const x = (ms: number): number => PAD + ((Math.min(full, Math.max(start, ms)) - start) / (full - start)) * (w - 2 * PAD)
  const msAt = (px: number): number => start + ((px - PAD) / (w - 2 * PAD)) * (full - start)

  // the programme: one lane per stage that has sets
  const lanes = useMemo(() => {
    const ids = [...new Set((day?.sets ?? []).map((s) => s.stage_id))]
    return ids.map((id) => ({ id, name: day?.sets.find((s) => s.stage_id === id)?.stage ?? id, sets: (day?.sets ?? []).filter((s) => s.stage_id === id) }))
  }, [day])

  // how full the fullest sector was, over the day so far (the frames): the soft curve behind the lanes
  const curve = useMemo(() => {
    const f = day?.frames
    if (!f || f.t.length === 0) return null
    const pts: [number, number][] = []
    for (let i = 0; i < f.t.length; i++) {
      if (f.t[i] > nowMs) break
      pts.push([f.t[i], f.fill[i].reduce((m, v) => Math.max(m, v), 0)])
    }
    return pts
  }, [day, nowMs])
  const roomy = useSyncExternalStore(subscribeRoomy, () => window.matchMedia(ROOMY).matches, () => false)
  const geo = geoOf(roomy, lanes.length)
  const H = geo.h
  const BASE = geo.base
  const ISSUE_Y = geo.issueY
  const LANE_H = geo.laneH
  const yFill = (v: number): number => BASE - (BASE - 20) * Math.min(1, Math.max(0, v))
  const area = curve && curve.length > 1 ? `M${x(curve[0][0])},${BASE} ${curve.map(([t, v]) => `L${x(t).toFixed(1)},${yFill(v).toFixed(1)}`).join(' ')} L${x(curve[curve.length - 1][0]).toFixed(1)},${BASE} Z` : null
  const line = curve && curve.length > 1 ? curve.map(([t, v], i) => `${i === 0 ? 'M' : 'L'}${x(t).toFixed(1)},${yFill(v).toFixed(1)}`).join(' ') : null

  // the forecast of the next hour for the fullest sector of the present: central line and band, right of „acum”
  const band = useMemo(() => {
    const sectors = present.forecast.sectors
    if (sectors.length === 0) return null
    const top = [...sectors].sort((a, b) => Math.max(...b.points.map((p) => p.high)) - Math.max(...a.points.map((p) => p.high)))[0]
    const t0 = Date.parse(present.cursor.now)
    const pts = [{ h: 0, value: top.now, low: top.now, high: top.now }, ...top.points]
    return { top, t0, pts }
  }, [present.forecast.sectors, present.cursor.now])
  const xs = (h: number): number => x(band ? band.t0 + h * MIN : 0)
  const bandPath = band ? `${band.pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xs(p.h).toFixed(1)},${yFill(p.high).toFixed(1)}`).join(' ')} ${[...band.pts].reverse().map((p) => `L${xs(p.h).toFixed(1)},${yFill(p.low).toFixed(1)}`).join(' ')} Z` : null
  const bandLine = band ? band.pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xs(p.h).toFixed(1)},${yFill(p.value).toFixed(1)}`).join(' ') : null

  const clamp = (ms: number): number => Math.min(limit, Math.max(start, ms))
  const move = (px: number): void => {
    const ms = clamp(msAt(px))
    setDrag(ms)
    tc.seek(ms)
  }
  const onDown = (e: ReactPointerEvent<HTMLDivElement>): void => {
    if ((e.target as HTMLElement).closest('[data-no-drag]')) return
    e.currentTarget.setPointerCapture(e.pointerId)
    tc.pause()
    move(e.clientX - e.currentTarget.getBoundingClientRect().left)
  }
  const onMove = (e: ReactPointerEvent<HTMLDivElement>): void => {
    if (drag === null) return
    move(e.clientX - e.currentTarget.getBoundingClientRect().left)
  }
  const onUp = (e: ReactPointerEvent<HTMLDivElement>): void => {
    if (drag === null) return
    e.currentTarget.releasePointerCapture(e.pointerId)
    setDrag(null)
  }
  const step = (minutes: number): void => {
    tc.pause()
    tc.seek(clamp(shown + minutes * MIN))
  }
  const onKey = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') step(e.shiftKey ? 30 : 5)
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') step(e.shiftKey ? -30 : -5)
    else if (e.key === ' ') {
      if (tc.playing) tc.pause()
      else tc.play()
    }
    else if (e.key === 'Home') tc.backToNow()
    else return
    e.preventDefault()
  }

  const px = x(shown)
  const nowX = x(nowMs)
  // before the first measure (the server's render, and the first of the browser) the track is a placeholder and the time is the view's own: nothing in it depends on this browser's clock
  const ready = width > 0
  const label = off || ready ? hhmm(shown, offsetMin) : present.clock
  const canPlay = !(live && !off)
  const replay = tc.replay
  const bubbleLeft = Math.min(w - 40, Math.max(40, px))

  return (
    <section data-simple={!detailed && !replay} className="tl ds-card" data-tour="time" aria-label={t('ctl.tl.aria')} data-testid="time-cursor" data-off={off} data-playing={tc.playing} data-folded={folded}>
      <div className="tl-row">
        <span className="tl-title ds-section-title">{t('ctl.tl.title')}</span>
        <span className="tl-legend" aria-hidden="true">
          <i data-k="set" />{t('ctl.tl.sets')} <i data-k="issue" />{t('ctl.tl.issues')} <i data-k="fc" />{t('ctl.tl.forecast')}
        </span>
        {/* the clock itself is said once, in the header of the room; here only whether the band stands on the present (the bubble on the track carries the moment) */}
        <span className="tl-time ds-num" data-testid="tl-time" title={label}>
          {off ? t('ctl.tl.notNow') : t('ctl.tl.now')}
        </span>
        {tc.loading && <span className="tl-dot" aria-hidden="true" title={t('ctl.tl.loading')} />}
        <Tooltip tip={canPlay ? (tc.playing ? t('ctl.tl.pause') : t('ctl.tl.play')) : t('ctl.tl.noFuture')}>
          <button type="button" className="tl-play" aria-label={tc.playing ? t('ctl.tl.pause') : t('ctl.tl.play')} disabled={!canPlay} aria-pressed={tc.playing} onClick={() => (tc.playing ? tc.pause() : tc.play())} data-testid="tl-play">
            {tc.playing ? (
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><rect x="2" y="1.5" width="3" height="9" rx="1" fill="currentColor" /><rect x="7" y="1.5" width="3" height="9" rx="1" fill="currentColor" /></svg>
            ) : (
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.5v9l7.5-4.5z" fill="currentColor" /></svg>
            )}
          </button>
        </Tooltip>
        {replay ? (
          <span className="tl-replay-chip" data-testid="replay-chip">
            {t('ctl.tl.replay', { place: replay.data.place, speed: replay.speed })}
          </span>
        ) : (
          <Segmented<`${Speed}`> label={t('ctl.tl.speed')} className="tl-speed" value={`${tc.speed}`} options={SPEEDS.map((s) => ({ id: s.id, label: s.label, props: { 'data-testid': `speed-${s.id}` } }))} onChange={(v) => tc.setSpeed(Number(v) as Speed)} />
        )}
        <span className="tl-end flex items-center gap-3">
          {off && (detailed || replay) && (
            <Button size="sm" variant="secondary" onClick={() => tc.backToNow()} data-testid="back-to-now" title="Home">
              {t('ctl.backToNow')}
            </Button>
          )}
          {foldSlot}
        </span>
      </div>

      <div ref={box} className="tl-track" hidden={folded} data-dragging={drag !== null} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} data-testid="tl-track">
        {!ready && <div style={{ height: H }} aria-hidden="true" />}
        {ready && !detailed && !replay && <svg className="ec-track" width={w} height="48" viewBox={`0 0 ${w} 48`} aria-hidden="true">
          {Array.from({ length: 19 }, (_, i) => {
            const time = start + i * HOUR
            const stride = w < 360 ? 6 : w < 640 ? 3 : 2
            return <g key={i}>
              <path d={`M${x(time)} 26v4`} stroke="var(--ds-control-edge)" />
              {i % stride === 0 && <text x={x(time)} y="16" textAnchor={i === 0 ? 'start' : i === 18 ? 'end' : 'middle'}>{hhmm(time, offsetMin)}</text>}
            </g>
          })}
          <path d={`M${PAD} 36 H${w-PAD}`} stroke="var(--ds-card-border)" strokeWidth="5" strokeLinecap="round"/>
          <path d={`M${PAD} 36 H${px}`} stroke="var(--ds-brand)" strokeWidth="5" strokeLinecap="round"/>
          <circle cx={px} cy="36" r="6.5" stroke="#fff" strokeWidth="2.5" fill="#ff9c51"/>
        </svg>}
        {ready && (detailed || replay) && <svg width={w} height={H} viewBox={`0 0 ${w} ${H}`} role="img" aria-label={t('ctl.tl.svg')}>
          <rect x={PAD} y={LANE_Y - 4} width={w - 2 * PAD} height={BASE - LANE_Y + 4} rx="6" className="tl-bed" />
          {Array.from({ length: 19 }, (_, i) => {
            const t = start + i * HOUR
            return (
              <g key={i}>
                <line x1={x(t)} x2={x(t)} y1={BASE} y2={BASE + 3} className="tl-tick" />
                {i % 2 === 0 && (
                  <text x={x(t)} y={H - 2} textAnchor="middle" className="tl-hour">
                    {hhmm(t, offsetMin).slice(0, 2)}
                  </text>
                )}
              </g>
            )
          })}
          {live && <rect x={nowX} y={LANE_Y - 4} width={Math.max(0, w - PAD - nowX)} height={BASE - LANE_Y + 4} rx="6" className="tl-nodata" />}
          {area && <path d={area} className="tl-area" />}
          {line && <path d={line} className="tl-line" />}
          {lanes.map((l, i) => (
            <g key={l.id} data-lane={i % 3}>
              {l.sets.map((s) => {
                const sx = x(start + s.from * MIN)
                const sw = Math.max(2, x(start + s.to * MIN) - sx - 1)
                const sy = LANE_Y + i * (LANE_H + LANE_GAP)
                const name = geo.chips ? chipLabel(s.artist, sw) : null
                return (
                  <g key={`${l.id}-${s.from}`}>
                    <rect x={sx} y={sy} width={sw} height={LANE_H} rx={geo.chips ? 3.5 : 2.5} className="tl-set" data-chip={geo.chips ? '' : undefined}>
                      <title>{t('ctl.tl.set', { stage: l.name, artist: s.artist, from: hhmm(start + s.from * MIN, offsetMin), to: hhmm(start + s.to * MIN, offsetMin) })}</title>
                    </rect>
                    {name && <text x={sx + 5} y={sy + LANE_H - 3.5} className="tl-set-name">{name}</text>}
                  </g>
                )
              })}
            </g>
          ))}
          {bandPath && (
            <g data-testid="forecast-band">
              <path d={bandPath} className="tl-band" />
              {bandLine && <path d={bandLine} className="tl-band-line" />}
            </g>
          )}
          {(day?.issues ?? []).map((s) => {
            const a = Date.parse(s.start)
            const b = s.end ? Date.parse(s.end) : nowMs
            return (
              <rect key={`${s.key}-${s.start}`} data-no-drag="" x={x(a)} y={ISSUE_Y} width={Math.max(4, x(b) - x(a))} height="4" rx="2" className="tl-issue" data-resolved={s.end !== null} style={{ fill: SEV_COLOR[s.severity] }} onClick={() => { tc.pause(); tc.seek(clamp(a)); onSelectPlace(s.work_point_id) }} tabIndex={-1}>
                <title>{`${s.place}: ${t('ctl.day.from', { t: hhmm(a, offsetMin) })}${s.end ? ` ${t('ctl.tl.until', { t: hhmm(b, offsetMin) })}` : `, ${t('ctl.day.open')}`}`}</title>
              </rect>
            )
          })}
          {(day?.announcements ?? []).map((a) => {
            const px = x(Date.parse(a.at))
            return (
              <path key={a.id} data-no-drag="" d={`M${px},${ISSUE_Y - 3} l3.2,3.2 l-3.2,3.2 l-3.2,-3.2 z`} className="tl-announce" data-testid="tl-announcement" style={{ fill: a.severity === 'urgent' ? 'var(--ds-scarlet)' : a.severity === 'atentie' ? 'var(--ds-warn)' : 'var(--ds-brand)' }}>
                <title>{t('ctl.tl.announce', { t: hhmm(Date.parse(a.at), offsetMin), target: tr(lang, a.target), title: a.title })}</title>
              </path>
            )
          })}
          {replay?.data.markers.map((m, i) => (
            <g key={`${m.at}-${i}`} data-testid="replay-marker" data-kind={m.kind}>
              <circle cx={x(Date.parse(m.at))} cy={ISSUE_Y - 5} r="3.5" className="tl-marker" data-kind={m.kind} />
              <title>{`${hhmm(Date.parse(m.at), offsetMin)} · ${tr(lang, m.label)}`}</title>
            </g>
          ))}
          <line x1={nowX} x2={nowX} y1={LANE_Y - 6} y2={BASE + 3} className="tl-now" />
          <text x={nowX + 4} y={LANE_Y - 5} className="tl-now-label">{t('ctl.tl.now')}</text>
          <g className="tl-head" data-smooth={tc.playing && drag === null && !reduced}>
            <line x1={px} x2={px} y1={LANE_Y - 8} y2={BASE + 3} className="tl-playhead" />
            <circle cx={px} cy={LANE_Y - 8} r="5" className="tl-knob" />
          </g>
        </svg>}
        {/* the bubble names the moment only while the band looks away from the present: at the present the header already says the time */}
        {ready && off && (detailed || replay || drag !== null) && <div className="tl-bubble ds-num" style={{ left: bubbleLeft }} data-smooth={tc.playing && drag === null && !reduced} aria-hidden="true">
          {label}
        </div>}
        {ready && <input
          type="range"
          className="tl-range"
          aria-label={t('ctl.tl.range')}
          aria-valuetext={off ? t('ctl.tl.valueOff', { label }) : t('ctl.tl.valueNow', { label })}
          min={0}
          max={Math.round((limit - start) / MIN)}
          step={1}
          value={Math.min(Math.round((limit - start) / MIN), Math.max(0, Math.round((shown - start) / MIN)))}
          onChange={() => undefined}
          onKeyDown={onKey}
        />}
      </div>
      {onDetails && !replay && <button className="ec-tl-expand" type="button" onClick={onDetails} aria-expanded={detailed} title={lang === 'en' ? 'Detailed timeline' : 'Cronologie detaliată'} aria-label={lang === 'en' ? 'Detailed timeline' : 'Cronologie detaliată'}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="M3 5h18M3 19h18M3 12h8m5 0h5M8 3v4m8 3v4M7 17v4"/></svg>
      </button>}
      {replay && !folded && (
        <p className="tl-caption" role="status" data-testid="replay-caption">
          {tr(lang, replay.data.headline)}.{' '}
          {replay.data.markers
            .filter((m) => Date.parse(m.at) <= shown)
            .slice(-1)
            .map((m) => `${hhmm(Date.parse(m.at), offsetMin)} · ${tr(lang, m.label)}`)
            .join('')}
          {replay.finished ? ` ${t('ctl.tl.backToPresent')}` : ''}
        </p>
      )}
      {off && !replay && <p className="sr-only" role="status">{frozenTip}</p>}
    </section>
  )
}
