'use client'

import dynamic from 'next/dynamic'
import { createPortal } from 'react-dom'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import type { ControlView } from '../../domain/control/view'
import type { MapData } from '../../domain/structura/map-data'
import type { Notes } from './map-layers'
import { GroundMap, wholeViewBox, zoneViewBox, type CameraMark } from '../harta/ground-map'
import { effectivePeople, planWalkers, walkingIds } from '../harta/flat-walk'
import { FlatWalkers } from './flat-walk'
import { boxString, fitAspect, parseBox, type Box } from '../harta/flat-view'
import type { Dir } from './map-screen'
import { useFlatNav, type FlatNav } from './use-flat-nav'
import { useMapNav } from './use-map-nav'
import { onOfferedMap } from '../prezentare/stage-store'
import { followAgain } from '../harta3d/follow-store'
import { FollowChip } from './follow-chip'
import type { HeatLayer, ZoneFocus } from '../harta3d/context'
import { saveChoice, useChoice, useReducedMotion, useWebgl } from '../harta3d/env'
import { SceneErrorBoundary } from '../harta3d/error-boundary'
import { decideMapMode } from '../harta3d/fallback'
import { Legend } from '../harta3d/legend'
import { QUALITIES, QUALITY_LABEL, saveQuality, useQuality } from '../harta3d/crowd/quality'
import type { ZoomCommand } from '../harta3d/rig'
import type { Scene3DProps } from '../harta3d/scene'
import { toScene } from '../harta3d/adapter'
import { crowdInputOf, graphOf } from '../harta3d/crowd/input'
import { planDots } from '../harta3d/crowd/dots'
import { planCrowd } from '../harta3d/crowd/plan'
import { decorOf } from '../../domain/structura/layouts'
import { Button } from '../ds/button'
import { Segmented } from '../ds/segmented'
import { Switch } from '../ds/field'
import { useT } from '../../lib/i18n/client'
import { tr } from '../../lib/i18n/glossary-control'

const FlatContext = createContext<ReactNode>(null)
const FlatWhileLoading = () => <>{useContext(FlatContext)}</>
const Scene3D = dynamic<Scene3DProps>(() => import('../harta3d/scene'), { ssr: false, loading: FlatWhileLoading })

export interface ControlMapProps {
  notes?: Notes
  filtered?: boolean
  guideLight?: number | null
  /** Where the switch between the 3D and the flat map is drawn: an element of the header of the map card. Null: no switch there (full screen). */
  headSlot?: HTMLElement | null
  /** The simulated cameras' markers (when switched on) and the cone of the one QM is talking about. */
  cameras?: CameraMark[] | null
  activeCamera?: CameraMark | null
  data: MapData
  view: ControlView
  skewMs: number
  /** The place whose panel is open (level three). */
  selected: string | null
  /** The zone that is open (level two), or null at the festival level. */
  zone: ZoneFocus | null
  /** A zone or a place was clicked: the room decides what opens. */
  onSelect(id: string): void
  /** The ground was clicked: one level up. */
  onUp(): void
  /** „Vedere de ansamblu”: back to the whole festival. */
  onOverview(): void
  onPerson(postId: string): void
  /** Pixels of the map's left side that a panel covers while a place or a zone is open. */
  coverPx?: number
  /** Pixels of the map's right side covered by the QM panel while it is open. */
  coverRightPx?: number
  /** The location heatmap's cells, or null while it is off; `onToggleHeat` is given only to sessions that may see location. */
  locationHeat?: HeatLayer | null
  heatOn?: boolean
  onToggleHeat?: () => void
  /** The map fills the window (the address says so); the button and the F key ask the room to toggle it. */
  full?: boolean
  onToggleFull?: () => void
  /** The legend was opened or closed: the room keeps its own lists over the map out of its way. */
  onLegend?(open: boolean): void
  /** What the location layer covers: the share of the people inside it is observed for (null: no data) and whether it is simulated. Null: not known yet. */
  coverage?: MapCoverage | null
}

export interface MapCoverage {
  pct: number | null
  /** How many people inside have location on: the ones the cells are drawn from. */
  active: number
  simulated: boolean
}

/** „Heatmap locație”: a switch on its own row of the map's settings. */
function HeatSwitch({ on, onToggle }: { on: boolean; onToggle(): void }) {
  const { t } = useT()
  return (
    <span className="map-set-row" data-testid="heat-toggle" data-on={on}>
      <span>{t('ctl.map.heat')}</span>
      <Switch checked={on} onChange={onToggle} label={t('ctl.map.heat')} />
    </span>
  )
}

const subscribeNever = (): (() => void) => () => {}

/**
 * „Setări hartă”: the „…” at the end of the row of map controls and the one panel it opens, at every width. What is used all the time (the
 * arrows, the zoom, full screen, the overview, Festival or flat) stays on the map; what is set once (how well it is drawn, the tour, the layers,
 * the legend) lives here. It closes on Escape and on a click outside.
 */
function MoreControls({ open, onToggle, onClose, children }: { open: boolean; onToggle(): void; onClose(): void; children: ReactNode }) {
  const { t } = useT()
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) onClose()
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open, onClose])
  return (
    <div ref={root} className="relative flex-none" onKeyDown={(e) => { if (e.key === 'Escape' && open) { e.stopPropagation(); onClose() } }}>
      <Button variant="secondary" size="sm" glass aria-expanded={open} aria-haspopup="dialog" aria-label={t('mapset.open')} title={t('mapset.open')} data-testid="more-controls" onClick={onToggle}>…</Button>
      {open && (
        <div className="map-settings map-chip absolute right-0 bottom-full mb-2 grid w-[min(19rem,80vw)] gap-3 rounded-card p-3" role="dialog" aria-label={t('mapset.open')} data-testid="map-settings">
          <p className="ds-title">{t('mapset.open')}</p>
          {children}
        </div>
      )}
    </div>
  )
}

/** One titled group of the map's settings. */
function SetGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid gap-1.5" role="group" aria-label={title}>
      <p className="ds-subtitle">{title}</p>
      {children}
    </div>
  )
}

const TURN_GLYPH: Record<Dir, string> = { left: '↺', right: '↻', up: '⤒', down: '⤓' }
const TURN_DIRS: readonly Dir[] = ['left', 'right', 'up', 'down']

/** The turn and the tilt of the 3D map, for a person with no mouse: held, they turn it like Q and E (or tilt it like shift and the arrows); a keyboard activation turns it a little. */
function TurnPad({ turn }: { turn(dir: Dir, on: boolean): void }) {
  const { t } = useT()
  const label: Record<Dir, string> = { left: t('ctl.map.turnLeft'), right: t('ctl.map.turnRight'), up: t('ctl.map.tiltUp'), down: t('ctl.map.tiltDown') }
  return (
    <div className="map-chip flex flex-none overflow-hidden rounded-ctl" role="group" aria-label={t('ctl.map.turnPad')} data-testid="map-turn">
      {TURN_DIRS.map((d, i) => (
        <button
          key={d}
          type="button"
          className={`zoom-btn touch-none ${i > 0 ? 'border-l border-line' : ''}`}
          aria-label={label[d]}
          title={label[d]}
          data-turn={d}
          onPointerDown={(e) => {
            try {
              e.currentTarget.setPointerCapture(e.pointerId)
            } catch {
              /* a pointer that is already gone: the press still counts */
            }
            turn(d, true)
          }}
          onPointerUp={() => turn(d, false)}
          onPointerCancel={() => turn(d, false)}
          onLostPointerCapture={() => turn(d, false)}
          onClick={(e) => {
            if (e.detail !== 0) return
            turn(d, true)
            setTimeout(() => turn(d, false), 260)
          }}
        >
          {TURN_GLYPH[d]}
        </button>
      ))}
    </div>
  )
}

const ARROW: Record<Dir, string> = { left: '←', right: '→', up: '↑', down: '↓' }
const DIRS: readonly Dir[] = ['left', 'up', 'down', 'right']

/** The four arrows of the on-screen pad: held, they move the map like the keys; a keyboard activation moves it for a moment. */
function MapPad({ press }: { press(dir: Dir, on: boolean): void }) {
  const { t } = useT()
  const label: Record<Dir, string> = { left: t('ctl.map.panLeft'), right: t('ctl.map.panRight'), up: t('ctl.map.panUp'), down: t('ctl.map.panDown') }
  return (
    <div className="map-chip flex flex-none overflow-hidden rounded-ctl" role="group" aria-label={t('ctl.map.pad')} data-testid="map-pad">
      {DIRS.map((d, i) => (
        <button
          key={d}
          type="button"
          className={`zoom-btn touch-none ${i > 0 ? 'border-l border-line' : ''}`}
          aria-label={label[d]}
          title={label[d]}
          data-dir={d}
          onPointerDown={(e) => {
            try {
              e.currentTarget.setPointerCapture(e.pointerId)
            } catch {
              /* a pointer that is already gone: the press still counts */
            }
            press(d, true)
          }}
          onPointerUp={() => press(d, false)}
          onPointerCancel={() => press(d, false)}
          onLostPointerCapture={() => press(d, false)}
          onClick={(e) => {
            // a click with no pointer behind it (Enter or Space on the focused button) moves the map for a moment
            if (e.detail !== 0) return
            press(d, true)
            setTimeout(() => press(d, false), 220)
          }}
        >
          {ARROW[d]}
        </button>
      ))}
    </div>
  )
}

const DURATION = 480
const easeInOut = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/** The flat map's `viewBox`, eased towards its target (SVG cannot transition it by itself). Jumps at once when motion is not wanted. */
function useEasedViewBox(target: string, animate: boolean): string {
  const [current, setCurrent] = useState(target)
  const from = useRef(target.split(' ').map(Number))
  const shown = useRef(target.split(' ').map(Number))
  useEffect(() => {
    const to = target.split(' ').map(Number)
    if (!animate) {
      from.current = to
      shown.current = to
      const id = requestAnimationFrame(() => setCurrent(target))
      return () => cancelAnimationFrame(id)
    }
    const start = performance.now()
    const a = [...shown.current]
    let id = 0
    const step = (now: number) => {
      const k = easeInOut(Math.min(1, (now - start) / DURATION))
      shown.current = a.map((v, i) => v + (to[i] - v) * k)
      setCurrent(shown.current.map((v) => v.toFixed(2)).join(' '))
      if (k < 1) id = requestAnimationFrame(step)
    }
    id = requestAnimationFrame(step)
    return () => cancelAnimationFrame(id)
  }, [target, animate])
  return current
}

/**
 * The map of the control room, edge to edge: the 3D ground when the browser can draw it, the flat one with the same tints and badges when
 * it cannot. Selecting a place, a zone or a person tells the room, which opens its panel; the room tells the map what to fly to.
 */
export function ControlMap({ notes, filtered, guideLight, cameras = null, activeCamera = null, data, view, skewMs, selected, zone, onSelect, onUp, onOverview, onPerson, coverPx = 0, coverRightPx = 0, locationHeat = null, heatOn = false, onToggleHeat, full = false, onToggleFull, headSlot = null, coverage = null, onLegend }: ControlMapProps) {
  const { t, lang, num } = useT()
  const webgl = useWebgl()
  const reducedMotion = useReducedMotion()
  const choice = useChoice()
  const [canvasError, setCanvasError] = useState(false)
  const [overviewTick, setOverviewTick] = useState(0)
  const [legend, setLegend] = useState(false)
  const [zoom, setZoom] = useState<ZoomCommand>({ n: 0, dir: 1 })
  const [tour, setTour] = useState({ n: 0, cancel: 0 })
  const [topDown, setTopDown] = useState(false)
  const overhead = topDown || !!view.safety.evacuation
  const [touring, setTouring] = useState(false)
  const quality = useQuality()
  const [more, setMore] = useState(false)
  const closeMore = useCallback(() => setMore(false), [])
  useEffect(() => {
    onLegend?.(legend)
  }, [legend, onLegend])
  const onTourEnd = useCallback(() => setTouring(false), [])
  const mode = decideMapMode({ webgl, reducedMotion, choice, canvasError })
  const onError = useCallback(() => setCanvasError(true), [])
  function start3d() {
    setCanvasError(false)
    saveChoice('3d')
  }

  const heat = useMemo(() => Object.fromEntries(view.sectors.map((s) => [s.id, s.fill])), [view.sectors])
  const alerts = useMemo(() => {
    const out: Record<string, 1 | 2 | 3> = {}
    for (const i of view.issues) if (i.progress?.stage !== 'rezolvat') out[i.work_point_id] = Math.max(out[i.work_point_id] ?? 0, i.severity) as 1 | 2 | 3
    return out
  }, [view.issues])
  // the report from the ground of the prepared evening: an exclamation mark at its place, which opens the report
  const incidentAt = view.evening?.incident?.work_point_id ?? null
  const incidentLabel = t('ctl.incident.open')
  const incident = useMemo(() => (incidentAt ? { id: incidentAt, label: incidentLabel } : null), [incidentAt, incidentLabel])
  const stageLines = useMemo(() => Object.fromEntries([...(notes ?? [])].map(([id,n]) => [id, n.label || (n.tone ? "!" : "")])), [notes])
  // the flat map: the same three levels, by zooming its viewBox and dimming what is outside the zone
  // the sheet is as wide as the map: the shares the panels cover come from their real widths
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const boxWidth = size.w
  useEffect(() => {
    const el = box.current
    if (!el) return
    const measure = () => {
      const r = el.getBoundingClientRect()
      setSize((s) => (s.w === Math.round(r.width) && s.h === Math.round(r.height) ? s : { w: Math.round(r.width), h: Math.round(r.height) }))
      // development only: the map must sit inside the window; if its frame grows past it, the height chain above it is broken
      if (process.env.NODE_ENV !== 'production' && window.innerWidth >= 1024 && r.height > window.innerHeight) console.warn(`Harta: cadrul are ${Math.round(r.height)} px într-o fereastră de ${window.innerHeight} px; lanțul de înălțimi s-a rupt.`)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const share = (px: number): number => (px > 0 ? Math.min(0.6, px / Math.max(1, boxWidth || 1000)) : 0)
  // the flat sheet is shaped like the window, so it fills it; the three levels frame it by its viewBox
  const aspect = size.w > 0 && size.h > 0 ? size.w / size.h : 0
  const wholeBox = useMemo(() => fitAspect(parseBox(wholeViewBox(data.layout)), aspect || 1), [data.layout, aspect])
  const target = useMemo(() => (zone ? zoneViewBox(zone.polygon, data.layout, 0.85, 1 - share(coverPx), share(coverRightPx), aspect || undefined) : boxString(wholeBox)), [zone, data.layout, coverPx, coverRightPx, boxWidth, aspect, wholeBox]) // eslint-disable-line react-hooks/exhaustive-deps
  const flatMode = mode.mode !== '3d'

  // movement: the keyboard, the on-screen pad and (flat map only) drag, pinch and wheel move one view; the 3D camera reads the same flags
  const shownRef = useRef<Box>(parseBox(target))
  const wholeRef = useRef<Box>(wholeBox)
  useEffect(() => {
    wholeRef.current = wholeBox
  })
  const flatNavRef = useRef<FlatNav | null>(null)
  const flatModeRef = useRef(flatMode)
  const toggleRef = useRef(onToggleFull)
  const mapNav = useMapNav({
    full,
    onZoom: (dir) => (flatModeRef.current ? flatNavRef.current?.zoom(dir) : setZoom((z) => ({ n: z.n + 1, dir }))),
    onFull: () => toggleRef.current?.(),
    onHeld: () => flatNavRef.current?.start(),
  })
  const flatNav = useFlatNav({ enabled: flatMode, shown: () => shownRef.current, whole: () => wholeRef.current, keys: mapNav.nav.keys, wheel: () => mapNav.nav.wheel })
  useEffect(() => {
    flatNavRef.current = flatNav
    flatModeRef.current = flatMode
    toggleRef.current = onToggleFull
  })
  // asking for the overview, or another zone, gives the framing back to the page: the person's own view is dropped
  const resetKey = `${zone?.id ?? ''}|${overviewTick}`
  const [seenReset, setSeenReset] = useState(resetKey)
  if (seenReset !== resetKey) {
    setSeenReset(resetKey)
    flatNav.reset()
  }
  const viewBox = useEasedViewBox(flatNav.box ? boxString(flatNav.box) : target, !reducedMotion && flatNav.box === null)
  useEffect(() => {
    shownRef.current = parseBox(viewBox)
  }, [viewBox])
  const zoneProp = useMemo(() => (zone ? { id: zone.id, places: new Set(zone.places) } : null), [zone])
  // the legend names only the kinds of place this map has
  const kindsOnMap = useMemo(() => [...new Set(data.work_points.map((w) => w.kind))], [data.work_points])
  // the arrows join the row only when the free part of the map is wide enough for them
  // the room the row of controls really has: its own width (it is placed between the left drawer and the right panel), so folding a panel gives it room
  const controls = useRef<HTMLDivElement>(null)
  const [controlsWidth, setControlsWidth] = useState(0)
  useEffect(() => {
    const el = controls.current
    if (!el) return
    const measure = () => setControlsWidth(Math.round(el.getBoundingClientRect().width))
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const showPad = controlsWidth >= 160
  const doOverview = () => {
    setOverviewTick((n) => n + 1)
    onOverview()
  }
  const sourceWords = view.data.source === 'simulator' ? t('ctl.data.sim') : view.data.source === 'live' ? t('ctl.data.live') : t('ctl.data.mixed')
  const coverSource = coverage?.simulated ? t('ctl.simulated') : t('ctl.live')
  // the map's own settings, one panel at every width: what is set once, not what is used all the time
  const settings = (
    <>
      {(mode.mode === '3d' || (mode.mode === 'flat' && mode.offer3d)) && (
        <SetGroup title={t('mapset.view')}>
          {mode.mode === '3d' && !view.safety.evacuation && (
            <Button variant="secondary" size="sm" aria-pressed={topDown} onClick={() => { setMore(false); setTopDown(!topDown); doOverview() }}>
              {t(topDown ? 'ctl.map.perspective' : 'ctl.map.overhead')}
            </Button>
          )}
          {mode.mode === '3d' && !overhead && (
            <Button variant="secondary" size="sm" aria-pressed={touring} data-testid="tour-button" onClick={() => { setMore(false); if (touring) { setTour((t) => ({ ...t, cancel: t.cancel + 1 })); setTouring(false) } else { setTouring(true); setTour((t) => ({ ...t, n: t.n + 1 })) } }}>{touring ? t('ctl.map.tourStop') : t('ctl.map.tour')}</Button>
          )}
          {/* in full screen the header of the map card is gone, and its switch with it: the way to the other map is here */}
          {mode.mode === '3d' && !headSlot && <Button variant="secondary" size="sm" onClick={() => saveChoice('plat')}>{t('ctl.map.flat')}</Button>}
          {mode.mode === 'flat' && mode.offer3d && <Button variant="secondary" size="sm" onClick={start3d}>{mode.reason === 'reduced-motion' ? t('ctl.map.start3d') : t('ctl.map.3d')}</Button>}
        </SetGroup>
      )}
      {mode.mode === '3d' && (
        <SetGroup title={t('ctl.map.quality')}>
          <div className="map-set-seg">
            {QUALITIES.map((q) => (
              <button key={q} type="button" className="seg-btn" aria-pressed={quality === q} onClick={() => saveQuality(q)}>{tr(lang, QUALITY_LABEL[q])}</button>
            ))}
          </div>
          <p className="ds-body">{t('mapset.quality.note')}</p>
        </SetGroup>
      )}
      {showPad && <SetGroup title={t('ctl.map.pad')}>
        <MapPad press={mapNav.press} />
        {mode.mode === '3d' && !overhead && <TurnPad turn={mapNav.turn} />}
      </SetGroup>}
      <SetGroup title={t('mapset.layers')}>
        {onToggleHeat && <HeatSwitch on={heatOn} onToggle={onToggleHeat} />}
        {onToggleHeat && heatOn && (
          <p className="ds-body" data-testid="heat-coverage">
            {!coverage ? t('mapset.heat.wait') : coverage.pct === null ? t('mapset.heat.none') : t('mapset.heat.cover', { pct: coverage.pct, n: num(coverage.active), source: coverSource })}
          </p>
        )}
        <span className="map-set-row" data-testid="legend-toggle">
          <span>{t('ctl.map.legend')}</span>
          <Switch checked={legend} onChange={() => setLegend((v) => !v)} label={t('ctl.map.legend')} />
        </span>
      </SetGroup>
    </>
  )
  // the dots are drawn after the first client render: they come from the telemetry of the moment, so the server's markup never has them to disagree with
  const mounted = useSyncExternalStore(subscribeNever, () => true, () => false)
  const dots = useMemo(() => {
    if (!flatMode || !mounted) return null
    const model = toScene(data)
    const decor = decorOf(data.layout)
    return planDots(planCrowd(crowdInputOf(view, model, decor, graphOf(decor), 3000)), 1200)
  }, [data, view, flatMode, mounted])
  const evacuation = useMemo(() => {
    const e = view.safety.evacuation
    if (!e) return null
    const exits = [...new Set(e.plan.routes.map((r) => r.exit_id))].map((id) => data.work_points.find((w) => w.id === id)).filter((w): w is NonNullable<typeof w> => !!w).map((w) => ({ x: w.x, z: w.z }))
    return { paths: e.plan.routes.map((r) => r.path), exits }
  }, [view.safety.evacuation, data.work_points])
  // the people on the way, from the same placements the 3D map walks: the flat map draws them from the same data and the same clock.
  // The map's own data is the snapshot of the page, so who stands where now comes from the placements (`effectivePeople`)
  const flatData = useMemo<MapData>(() => (flatMode ? { ...data, people: effectivePeople(data.people, view.placements) } : data), [flatMode, data, view.placements])
  const walkers = useMemo(() => (flatMode && mounted ? planWalkers(flatData, view.placements) : []), [flatMode, mounted, flatData, view.placements])
  const walking = useMemo(() => walkingIds(walkers), [walkers])
  const flat = (
    <GroundMap data={flatData} fill crowdDots={dots} walking={walking} walkers={walkers.length > 0 ? <FlatWalkers walkers={walkers} places={data.work_points} skewMs={skewMs} reduced={reducedMotion} /> : null} evacuation={evacuation} cameras={cameras} activeCamera={activeCamera} selected={selected} heat={heat} alerts={alerts} incident={incident} zone={zoneProp} viewBox={viewBox} stageLines={stageLines} locationHeat={locationHeat} onOpenZone={onSelect} onOpenPlace={onSelect} hrefFor={(id) => `/control?loc=${encodeURIComponent(id)}`} personHref={(id) => `/control?post=${encodeURIComponent(id)}`} />
  )
  const onZoomButton = (dir: 1 | -1): void => {
    if (flatMode) flatNav.zoom(dir)
    else setZoom((z) => ({ n: z.n + 1, dir }))
  }
  // the remote's commands for the map (the stage screen only: nothing is offered anywhere else): the same moves as the buttons
  const remoteMove = useRef<(cmd: string) => void>(() => {})
  useEffect(() => {
    remoteMove.current = (cmd: string) => {
      if (cmd === 'overview') doOverview()
      else if (cmd === 'zoom-in') onZoomButton(1)
      else if (cmd === 'zoom-out') onZoomButton(-1)
      else if (cmd === 'tour' && !touring && !overhead) {
        setTouring(true)
        setTour((x) => ({ ...x, n: x.n + 1 }))
      } else if (cmd === 'tour-stop' && touring) {
        setTour((x) => ({ ...x, cancel: x.cancel + 1 }))
        setTouring(false)
      } else if (cmd === 'follow') followAgain()
      else if (cmd.startsWith('fly:')) onSelect(cmd.slice(4))
    }
  })
  useEffect(() => onOfferedMap((cmd) => remoteMove.current(cmd)), [])
  const zoomPair = (
    <div className="map-chip flex flex-none overflow-hidden rounded-ctl" role="group" aria-label="Zoom">
      <button type="button" className="zoom-btn" aria-label={t('ctl.map.zoomIn')} title={t('ctl.map.zoomInTitle')} onClick={() => onZoomButton(1)}>+</button>
      <button type="button" className="zoom-btn border-l border-line" aria-label={t('ctl.map.zoomOut')} title={t('ctl.map.zoomOutTitle')} onClick={() => onZoomButton(-1)}>−</button>
    </div>
  )
  const fullButton = onToggleFull && (
    <Button variant="secondary" size="sm" glass className="flex-none" aria-pressed={full} title={t('ctl.map.fullTitle')} aria-label={full ? t('ctl.map.fullExit') : t('ctl.map.full')} data-testid="map-full" onClick={onToggleFull}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="18" height="18" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={full ? 'M9 4v5H4m11-5v5h5M4 15h5v5m6 0v-5h5' : 'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5'}/>
      </svg>
    </Button>
  )
  // the switch between the two maps, drawn in the header of the map card (the room gives the place): the same choice the buttons of the map make
  const modeSwitch = headSlot && createPortal(
    <Segmented<'3d' | 'plat'>
      label={t('ctl.map.mode')}
      className="map-mode-seg"
      value={mode.mode === '3d' ? '3d' : 'plat'}
      options={[
        { id: '3d', label: '3D', props: { 'data-testid': 'map-mode-3d', title: t('ctl.map.3d'), ...(mode.mode !== '3d' && !mode.offer3d ? { 'aria-disabled': 'true' } : {}) } },
        { id: 'plat', label: '2D', props: { 'data-testid': 'map-mode-flat' } },
      ]}
      onChange={(next) => {
        if (next === 'plat' && mode.mode === '3d') saveChoice('plat')
        if (next === '3d' && mode.mode !== '3d' && mode.offer3d) start3d()
      }}
    />,
    headSlot,
  )
  return (
    <div ref={box} className="map-surface absolute inset-0" data-testid="control-map" data-mode={mode.mode} data-full={full} tabIndex={0} role="group" aria-label={t('ctl.map.aria')} aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight W A S D Q E Shift+ArrowLeft Shift+ArrowRight Shift+ArrowUp Shift+ArrowDown + - F" {...mapNav.focusProps} onPointerDownCapture={(e) => { if (e.target === e.currentTarget || !(e.target as HTMLElement).closest('button,a,input,select,textarea,[tabindex]')) e.currentTarget.focus({ preventScroll: true }) }}>
      {modeSwitch}
      {mode.mode === '3d' && !overhead && <FollowChip placeName={(wid) => data.work_points.find((w) => w.id === wid)?.name ?? wid} simulated={view.data.source !== 'live'} x={coverPx > 0 ? coverPx + 12 : 12} />}
      {mode.mode === '3d' ? (
        <FlatContext.Provider value={flat}>
          <SceneErrorBoundary onError={onError}>
            <Scene3D notes={notes} filtered={filtered} overhead={overhead} data={data} selected={selected} animate={mode.animate} overviewTick={overviewTick} onOpenPoint={onSelect} onOpenPerson={onPerson} onOverview={onUp} onError={onError} control={guideLight == null ? view : { ...view, clock: String(Math.floor(guideLight / 60)) + ':' + String(guideLight % 60).padStart(2, '0') }} skewMs={skewMs} coverPx={coverPx} coverRightPx={coverRightPx} zoom={zoom} tour={tour} onTourEnd={onTourEnd} zone={zone} heat={locationHeat} nav={mapNav.nav} cameras={cameras} activeCamera={activeCamera} />
          </SceneErrorBoundary>
        </FlatContext.Provider>
      ) : (
        // the handlers of the flat map's gestures read their own state only when an event comes, never while rendering
        // eslint-disable-next-line react-hooks/refs
        <div ref={flatNav.attach} className="absolute inset-0 touch-none overflow-hidden" data-testid="flat-surface" {...flatNav.bind}>
          {flat}
        </div>
      )}
      <div ref={controls} className="map-controls pointer-events-none absolute flex items-end justify-end gap-2 text-sm [&>*]:pointer-events-auto" style={{ left: `${coverPx > 0 ? coverPx + 12 : 12}px` }} data-tour-avoid="children" data-testid="map-controls">

        {zoomPair}
        <Button variant="secondary" size="sm" glass className="flex-none" onClick={doOverview} aria-label={t('ctl.map.overview')} title={t('ctl.map.overview')}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="7"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/><circle cx="12" cy="12" r="1.4"/>
          </svg>
        </Button>
        {fullButton}
        <MoreControls open={more} onToggle={() => setMore((v) => !v)} onClose={closeMore}>{settings}</MoreControls>
      </div>
      {/* why the map is flat: said once on the right; a window opened on that side (QM, the messages) or the legend takes its place */}
      {coverRightPx === 0 && !legend && mode.mode === 'flat' && mode.reason === 'no-webgl' && <p role="status" className="map-chip map-notice pointer-events-none absolute max-w-[min(20rem,38%)] rounded-ctl px-3 py-1.5 text-body" data-testid="map-notice">{t('ctl.map.noWebgl')}</p>}
      {coverRightPx === 0 && !legend && mode.mode === 'flat' && mode.reason === 'reduced-motion' && <p role="status" className="map-chip map-notice pointer-events-none absolute max-w-[min(20rem,38%)] rounded-ctl px-3 py-1.5 text-body" data-testid="map-notice">{t('ctl.map.reduced')}</p>}
      {activeCamera && (
        <p role="status" className="map-chip map-camera-tag pointer-events-none absolute rounded-ctl px-3 py-1.5 text-body font-semibold" style={{ left: `${coverPx > 0 ? coverPx + 12 : 12}px` }} data-testid="camera-tag-map">
          {t('qm.camera.tag')} · {activeCamera.id}
        </p>
      )}
      {legend && (
        <div className="map-legend absolute" style={{ left: `${coverPx > 0 ? coverPx + 12 : 12}px` }}>
          <Legend
            kinds={mode.mode === '3d' ? kindsOnMap : []}
            layers={{
              tintSource: sourceWords,
              people: mode.mode === '3d' && data.people.some((p) => p.lit),
              alerts: Object.keys(alerts).length > 0,
              walkers: view.placements.some((p) => p.moving_from !== null),
              cameras: (cameras?.length ?? 0) > 0 || activeCamera !== null,
              evacuation: view.safety.evacuation !== null,
              heat: heatOn && onToggleHeat ? { pct: coverage?.pct ?? null, source: coverSource } : null,
            }}
          />
          <button type="button" className="map-legend-close" aria-label={t('mapset.close')} title={t('mapset.close')} onClick={() => setLegend(false)}>
            <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          </button>
        </div>
      )}
    </div>
  )
}
