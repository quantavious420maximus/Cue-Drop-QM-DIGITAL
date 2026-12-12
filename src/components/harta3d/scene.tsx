'use client'

import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer, FXAA, N8AO, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { Color } from 'three'
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { toScene, type SceneModel } from './adapter'
import { createAssets } from './assets'
import { seeded, toWorldFree } from './coords'
import { Bar, Command, GenericMarker, Gate, InfoPoint, SanitaryBlock, SectorMarker, Shop } from './buildings'
import { DEFAULT_VIEW } from './camera'
import { SceneContext, useScene, type HeatLayer, type SceneContextValue, type StaticParts, type ZoneFocus } from './context'
import { LocationHeat } from './location-layer'
import { ZoneDim } from './zone-dim'
import { watchContext } from './context-loss'
import { GateLines } from './crowd/gate-lines'
import { Figures, type StageWash } from './crowd/figures'
import { graphOf, crowdInputOf } from './crowd/input'
import { planCrowd } from './crowd/plan'
import { AUTO_START, createGovernor, createStallWatch, LADDER, profileOf, setCrowdInfo, useQuality, type Quality } from './crowd/quality'
import { softwareRenderer } from './env'
import { Garlands, Palms, Trees } from './decor'
import { Environment } from './environment'
import { ShadowFlags } from './shadow-flags'
import { Surroundings } from './surroundings'
import { Traffic } from './traffic'
import { Fences, ZoneLayer } from './zones-layer'
import { IssueMarkers, Ripples } from './control-layer'
import { CameraLayer } from './camera-layer'
import type { CameraMark } from '../harta/ground-map'
import { EvacuationRoutes } from './evacuation-layer'
import type { ControlView } from '../../domain/control/view'
import { SceneErrorBoundary } from './error-boundary'
import { GlowPools, Ground } from './ground'
import { CompassOverlay, CompassProbe, type CompassRefs } from './compass'
import { Labels } from './labels'
import { LIVE_BROWSER_EVENT, workPointsOf } from '../../lib/live-client'
import type { LiveEvent } from '../../domain/live/types'
import type { MapData } from '../../domain/structura/map-data'
import { SelectionRing, PulseRings } from './markers'
import { lightingAt } from './daylight'
import { LightRig, minuteOfScene } from './lights'
import { PersonLines, People } from './people'
import { Rig, type Focus, type MapNav, type TourCommand, type ZoomCommand } from './rig'
import { Sky } from './sky'
import { useT } from '../../lib/i18n/client'
import { initialState, PULSE_MS, sceneReducer } from './state'
import { Stage } from './stage'
import { Stands } from './stands'

export interface Scene3DProps {
  notes?: import('../control/map-layers').Notes
  filtered?: boolean
  data: MapData
  /** The work point whose panel is open (from the address). */
  selected: string | null
  /** False when the person asked for less motion: nothing moves by itself. */
  animate: boolean
  /** Goes up by one each time the person asks for the overview. */
  overviewTick: number
  onOpenPoint(id: string): void
  onOpenPerson(id: string): void
  onOverview(): void
  /** The canvas threw, or the graphics context was lost. */
  onError(): void
  /** Event Control's numbers, when the map is the control room's: tints, issue rings, walking people, quieter stages. */
  control?: ControlView | null
  overhead?: boolean
  /** The server's clock minus this browser's, in milliseconds. */
  skewMs?: number
  /** How many pixels of the canvas, from its left edge, a panel covers while a place is open: the camera centres the place in the rest. */
  coverPx?: number
  /** The same for the right side: the QM panel, while it is open. */
  coverRightPx?: number
  /** The + and - buttons of the page. */
  zoom?: ZoomCommand
  /** The cinematic tour (start and stop), and the call when it ends. */
  tour?: { n: number; cancel: number }
  onTourEnd?(): void
  /**
   * The zone opened on the map (Event Control's drill-in), or null at the festival level. When this prop is given at all the page owns the
   * levels: Escape is the page's, a click on a zone or a place is reported through `onOpenPoint` and the page decides what opens.
   */
  zone?: ZoneFocus | null
  /** The location heatmap, or null while it is off. */
  heat?: HeatLayer | null
  /** The arrows held and whether a plain wheel zooms: the page changes these without a render, the camera reads them. */
  nav?: MapNav
  /** The simulated cameras' markers (null while off) and the one QM is talking about. */
  cameras?: CameraMark[] | null
  activeCamera?: CameraMark | null
}

const signature = (m: SceneModel) => m.points.map((p) => `${p.id}:${p.kind}:${p.name}:${p.world.x}:${p.world.z}:${p.yaw}:${p.size ?? ''}`).join('|') + `|${m.decor.length}|${m.zones.length}|${m.fences.length}|${m.quadrants.map((q) => `${q.x0},${q.z0},${q.x1},${q.z1}`).join(';')}`
const staticOf = (m: SceneModel): StaticParts => ({ quadrants: m.quadrants, paths: m.paths, crowds: m.crowds, queues: m.queues, trees: m.trees, poles: m.poles, garlands: m.garlands, decor: m.decor, zones: m.zones, fences: m.fences })

/** The parts that depend only on where the places are keep their identity while only badges and people change. */
function useStaticParts(model: SceneModel): StaticParts {
  const sig = signature(model)
  const [held, setHeld] = useState(() => ({ sig, parts: staticOf(model) }))
  if (held.sig !== sig) {
    const next = { sig, parts: staticOf(model) }
    setHeld(next)
    return next.parts
  }
  return held.parts
}

/** The coastal layout leaves a strip between the railway and the west car park,
 * and a strip behind the camping area. Fill those outer edges in the same
 * instanced tree batch without touching the event footprint or its routes. */
function coastalTrees(trees: SceneModel['trees']) {
  const result = [...trees]
  const rnd = seeded(381)
  const stand = (x: number, z: number) => {
    result.push({ x, z, turn: rnd() * Math.PI * 2, scale: .58 + rnd() * .88 })
  }
  for (let i = 0; i < 180; i++) stand(rnd() * 185 - 141, -97 - rnd() * 16)
  for (let i = 0; i < 72; i++) stand(-73 - rnd() * 12, -43 + rnd() * 91)
  for (let i = 0; i < 44; i++) stand(7 + rnd() * 42, -64 - rnd() * 27)
  return result
}

/** Palms stand at the two sides of every stage, a few steps out from the speakers. */
function palmsOf(points: SceneModel['points']): { x: number; z: number }[] {
  const out: { x: number; z: number }[] = []
  for (const p of points) {
    if (p.kind !== 'scena') continue
    const half = p.main ? 12 : p.size === 'platforma' ? 6 : 9
    const c = Math.cos(p.yaw)
    const s = Math.sin(p.yaw)
    for (const side of [-1, 1]) for (const k of [0, 1]) {
      const lx = side * (half + 3.5 + k * 2.6)
      const lz = 2.5 + k * 3.5
      out.push({ x: p.world.x + lx * c + lz * s, z: p.world.z - lx * s + lz * c })
    }
  }
  return out
}

/** The places of the cinematic tour: an entrance, the main stage, the food court, the second big stage. */
function tourOf(points: SceneModel['points']): TourCommand['stops'] {
  const stop = (p: SceneModel['points'][number]) => ({ kind: p.kind, x: p.world.x, z: p.world.z, main: p.main, yaw: p.yaw })
  const gate = points.find((p) => p.kind === 'poarta' && !/fast/i.test(`${p.name} ${p.label}`)) ?? points.find((p) => p.kind === 'poarta')
  const stages = points.filter((p) => p.kind === 'scena')
  const main = stages.find((p) => p.main) ?? stages[0]
  const second = stages.filter((p) => p !== main).sort((a, b) => (b.size === 'mare' ? 1 : 0) - (a.size === 'mare' ? 1 : 0))[0]
  const stands = points.filter((p) => p.kind === 'stand')
  const out: TourCommand['stops'] = []
  if (gate) out.push(stop(gate))
  if (main) out.push(stop(main))
  if (stands.length > 0) out.push({ kind: 'stand', x: stands.reduce((n, p) => n + p.world.x, 0) / stands.length, z: stands.reduce((n, p) => n + p.world.z, 0) / stands.length, main: false, yaw: 0 })
  if (second) out.push(stop(second))
  return out
}

/** A stage colour made pale for the light it throws on the crowd: the hue stays, the candy goes. */
const soften = (hex: string): string => `#${new Color(hex).lerp(new Color('#ffffff'), 0.5).getHexString()}`

const setCursor = (el: HTMLElement, value: string) => {
  el.style.cursor = value
}

function FrameGovernor({ quality, onSlow, onStall }: { quality: Quality; onSlow(): void; onStall(): void }) {
  const governor = useMemo(() => createGovernor(1000 / 30, 3000), [])
  const stall = useMemo(() => createStallWatch(), [])
  const born = useRef(0)
  useFrame((_, dt) => {
    if (quality !== 'auto') return
    const now = performance.now()
    if (born.current === 0) born.current = now
    // the first seconds are the load and the intro move: they do not count
    if (now - born.current < 4000) return
    // a renderer that cannot cope (several frames in a row of a third of a second and more) goes to the lowest level at once: while it draws such frames
    // the page answers nothing else, QM's answer included
    if (stall.push(dt * 1000)) return onStall()
    if (governor.push(dt * 1000, now)) onSlow()
  })
  return null
}

/** In the still mode (no animation) a frame is drawn only when something changed: this asks for one. */
function Invalidator() {
  const invalidate = useThree((s) => s.invalidate)
  const { state, model } = useScene()
  useEffect(() => {
    invalidate()
  }, [state, model, invalidate])
  return null
}

function Cursor() {
  const gl = useThree((s) => s.gl)
  const { state } = useScene()
  useEffect(() => {
    setCursor(gl.domElement, state.hovered ? 'pointer' : 'grab')
  }, [gl, state.hovered])
  return null
}

/** The places of the ground, each drawn by its kind. */
function Places({ assets }: { assets: ReturnType<typeof createAssets> }) {
  const { model } = useScene()
  const stands = useMemo(() => model.points.filter((p) => p.kind === 'stand'), [model.points])
  const hueOf = useMemo(() => new Map(model.quadrants.map((q) => [q.id, q.hue])), [model.quadrants])
  return (
    <group>
      {model.points.map((p) => {
        switch (p.kind) {
          case 'scena':
            return <Stage key={p.id} point={p} assets={assets} />
          case 'poarta':
            return <Gate key={p.id} point={p} assets={assets} />
          case 'bar':
            return <Bar key={p.id} point={p} assets={assets} />
          case 'bloc_sanitar':
            return <SanitaryBlock key={p.id} point={p} assets={assets} />
          case 'magazin':
            return <Shop key={p.id} point={p} assets={assets} />
          case 'punct_info':
            return <InfoPoint key={p.id} point={p} assets={assets} />
          case 'central':
            return <Command key={p.id} point={p} assets={assets} />
          case 'sector':
            return <SectorMarker key={p.id} point={p} assets={assets} hue={hueOf.get(p.id) ?? 220} />
          case 'stand':
            return null
          default:
            return <GenericMarker key={p.id} point={p} assets={assets} />
        }
      })}
      <Stands points={stands} assets={assets} />
    </group>
  )
}

/** N8AO's own pass encodes its result for the screen; the tone mapping after it does that too, so its encoding is switched off. */
const noGamma = (pass: { configuration: { gammaCorrection: boolean } } | null): void => {
  if (pass) pass.configuration.gammaCorrection = false
}

function World({ assets, notes, filtered }: { assets: ReturnType<typeof createAssets> } & Pick<Scene3DProps, 'notes' | 'filtered'>) {
  const { model, stat, animate, zone, light, lightStart, plan, profile, control } = useScene()
  const publicPlan = useMemo(() => {
    if (!plan) return null
    const tasks = plan.tasks.filter((task) => task.flavour !== 'gate-queue')
    return { ...plan, tasks, figures: tasks.reduce((n, task) => n + task.figures, 0) }
  }, [plan])
  const washes = useMemo<StageWash[]>(
    () => model.points.filter((p) => p.kind === 'scena').slice(0, 6).map((p) => ({ x: p.world.x + Math.sin(p.yaw) * (p.ringRadius + 12), z: p.world.z + Math.cos(p.yaw) * (p.ringRadius + 12), r: p.main ? 32 : 20, color: soften(p.color), on: control?.stages.find((s) => s.id === p.id)?.act != null })),
    [model.points, control],
  )
  const palmSpots = useMemo(() => palmsOf(model.points), [model.points])
  const coast = !!control && stat.decor.some(item => item.kind === 'sea')
  const trees = useMemo(() => coast ? coastalTrees(stat.trees) : stat.trees, [coast, stat.trees])
  return (
    <>
      <LightRig lightRef={light} />
      <Environment />
      <Sky light={light} start={lightStart} />
      <Ground />
      <Surroundings decor={stat.decor} assets={assets} />
      <Traffic decor={stat.decor} />
      <ZoneLayer zones={stat.zones} />
      <Fences fences={stat.fences} assets={assets} />
      <GlowPools assets={assets} />
      <LocationHeat assets={assets} />
      <Places assets={assets} />
      <Trees trees={trees} assets={assets} />
      <Palms at={palmSpots} />
      <Garlands poles={stat.poles} garlands={stat.garlands} assets={assets} />
      <GateLines plan={plan} animate={animate} />
      <Figures plan={publicPlan} animate={animate} washes={washes} />
      <People people={model.people} assets={assets} />
      <PersonLines people={model.people} assets={assets} />
      <SelectionRing assets={assets} />
      <IssueMarkers assets={assets} />
      <Ripples assets={assets} />
      <EvacuationRoutes assets={assets} />
      <CameraLayer assets={assets} />
      <PulseRings assets={assets} />
      <Labels points={model.points} notes={notes} filtered={filtered} />
      <ShadowFlags signature={`${model.points.length}:${stat.trees.length}:${stat.decor.length}`} />
      <EffectComposer multisampling={0} enableNormalPass={false}>
        <N8AO ref={noGamma} aoRadius={2.6} distanceFalloff={1.4} intensity={profile.ao === 'high' ? 2.4 : 1.8} quality={profile.ao === 'high' ? 'medium' : 'low'} halfRes={profile.ao !== 'high'} enabled={profile.ao !== 'off'} />
        <ZoneDim zone={zone} />
        <Bloom intensity={0.35} luminanceThreshold={1.02} luminanceSmoothing={0.25} mipmapBlur radius={0.55} />
        <ToneMapping mode={ToneMappingMode.NEUTRAL} />
        <FXAA />
      </EffectComposer>
      <Cursor />
      <Invalidator />
    </>
  )
}

function Tag({ ctx }: { ctx: SceneContextValue }) {
  const { t } = useT()
  const h = ctx.state.hovered
  let text = ''
  if (h?.kind === 'point') {
    const p = ctx.model.points.find((x) => x.id === h.id)
    if (p) text = `${p.label}${p.kind === 'central' ? '' : ` · ${t('map.onDuty', { n: p.on_duty })}`}${p.total > 0 ? ` · ${t('map.todo', { n: p.total })}` : ''}`
    else {
      const z = ctx.model.zones.find((x) => x.id === h.id)
      if (z) text = `${z.name} · ${z.type}`
    }
  } else if (h?.kind === 'person') {
    const p = ctx.model.people.find((x) => x.id === h.id)
    if (p) text = `${p.holder}, ${p.title} (${p.department_name})`
  }
  if (!text) return null
  return (
    <p role="status" className="map-chip pointer-events-none absolute bottom-3 left-3 max-w-[85%] rounded-ctl px-3 py-1.5 text-body font-medium">
      {text}
    </p>
  )
}

/**
 * The 3D map. It takes `MapData` and nothing else about the app, and tells the page what was opened (a place, a person, the overview)
 * through callbacks; the page opens the same panels as the flat map. Animation runs in frame callbacks on refs: React state changes
 * only on pointer events, the department picked, a live event and new data.
 */
export default function Scene3D({ notes, filtered, data, overhead = false, selected, animate, overviewTick, onOpenPoint, onOpenPerson, onOverview, onError, control = null, skewMs = 0, coverPx = 0, coverRightPx = 0, zoom, tour, onTourEnd, zone, heat = null, nav, cameras = null, activeCamera = null }: Scene3DProps) {
  const owned = zone !== undefined
  const zoneFocus = zone ?? null
  const zonePlaces = useMemo<ReadonlySet<string>>(() => new Set(zoneFocus?.places ?? []), [zoneFocus])
  const model = useMemo(() => toScene(data, zoneFocus ? zonePlaces : null), [data, zoneFocus, zonePlaces])
  const stat = useStaticParts(model)
  const [state, dispatch] = useReducer(sceneReducer, undefined, () => initialState(selected, data.department_id))
  const [hidden, setHidden] = useState(false)
  const { t } = useT()
  const [lost, setLost] = useState(false)
  const compass: CompassRefs = { needle: useRef(null), bar: useRef(null), label: useRef(null) }

  const assets = useMemo(() => createAssets(), [])
  const [lightStart] = useState(() => lightingAt(minuteOfScene(control)))
  const light = useRef(lightStart)
  const quality = useQuality()
  // a software renderer starts Auto at the lowest level: at the usual one it draws a frame in a second or more, and while it does the page answers nothing else
  const [step, setStep] = useState(() => (softwareRenderer() ? LADDER.length - 1 : AUTO_START))
  // Reserve 1x for software, sustained stalls and explicit Eco.
  const onSlow = useCallback(() => setStep((n) => n < LADDER.length - 2 ? n + 1 : n), [])
  const onStall = useCallback(() => setStep(LADDER.length - 1), [])
  const profile = profileOf(quality, step)
  const graph = useMemo(() => graphOf(stat.decor), [stat.decor])
  const plan = useMemo(() => (control ? planCrowd(crowdInputOf(control, model, stat.decor, graph, profile.cap)) : null), [control, model, stat.decor, graph, profile.cap])
  useEffect(() => {
    setCrowdInfo(plan ? { perFigure: plan.perFigure, figures: plan.figures, step } : null)
    return () => setCrowdInfo(null)
  }, [plan, step])
  useEffect(() => () => assets.dispose(), [assets])

  // the address is the truth for what is open: back, forward and the panel's own links move the camera too
  useEffect(() => {
    dispatch({ type: 'select', id: selected })
  }, [selected])
  const department = data.department_id
  useEffect(() => {
    dispatch({ type: 'department', id: department })
  }, [department])

  // a live event about a work point makes it pulse
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = []
    const onLive = (e: Event) => {
      const ids = workPointsOf((e as CustomEvent<LiveEvent[]>).detail ?? [])
      if (ids.length === 0) return
      const now = Date.now()
      dispatch({ type: 'pulse', ids, now })
      timers.push(setTimeout(() => dispatch({ type: 'expire', now: Date.now() }), PULSE_MS + 60))
    }
    window.addEventListener(LIVE_BROWSER_EVENT, onLive)
    return () => {
      window.removeEventListener(LIVE_BROWSER_EVENT, onLive)
      timers.forEach(clearTimeout)
    }
  }, [])

  // the loop rests while the tab is hidden
  useEffect(() => {
    const onVis = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  const selectedNow = state.selected
  useEffect(() => {
    if (owned) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      dispatch({ type: 'escape' })
      if (selectedNow !== null) onOverview()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedNow, onOverview, owned])

  const ctx: SceneContextValue = {
    model,
    stat,
    state,
    dispatch,
    animate,
    control,
    skewMs,
    zone: zoneFocus,
    cameras,
    activeCamera,
    zonePlaces,
    heat,
    light,
    lightStart,
    plan,
    profile,
    openPoint: (id) => {
      dispatch({ type: 'select', id })
      onOpenPoint(id)
    },
    openPerson: onOpenPerson,
    overview: () => {
      dispatch({ type: 'select', id: null })
      onOverview()
    },
  }

  const tourStops = useMemo(() => tourOf(model.points), [model.points])
  const tourCommand = useMemo<TourCommand | undefined>(() => (tour ? { n: tour.n, cancel: tour.cancel, stops: tourStops } : undefined), [tour, tourStops])
  const focusPoint = state.selected ? model.points.find((p) => p.id === state.selected) : undefined
  const focusZone = !focusPoint && !zoneFocus && state.selected ? model.zones.find((z) => z.id === state.selected) : undefined
  const zoneWorld = focusZone ? toWorldFree(focusZone.polygon.reduce((n, p) => n + p[0], 0) / focusZone.polygon.length, focusZone.polygon.reduce((n, p) => n + p[1], 0) / focusZone.polygon.length) : null
  const fit = useMemo(() => (zoneFocus ? zoneFocus.polygon.map(([x, z]) => toWorldFree(x, z)) : null), [zoneFocus])
  const focus: Focus | null = focusPoint
    ? { id: focusPoint.id, kind: focusPoint.kind, x: focusPoint.world.x, z: focusPoint.world.z, main: focusPoint.main, yaw: focusPoint.yaw }
    : zoneFocus && fit
      ? { id: `zona:${zoneFocus.id}`, kind: 'zona', x: 0, z: 0, main: false, yaw: 0, fit }
      : focusZone && zoneWorld
        ? { id: focusZone.id, kind: 'zona', x: zoneWorld.x, z: zoneWorld.z, main: false, yaw: 0 }
        : null

  return (
    <div className="relative h-full w-full">
      <SceneErrorBoundary onError={onError}>
        <Canvas
          style={overhead ? {
            top: 'var(--ov-top, 0px)',
            height: 'max(1px, calc(100% - var(--ov-top, 0px) - var(--ov-bottom, 0px) - 2.5rem))',
            width: 'max(1px, calc(100% - var(--ov-right, 0px)))',
          } : undefined}
          dpr={profile.dpr}
          shadows="soft"
          frameloop={animate ? (hidden ? 'never' : 'always') : 'demand'}
          camera={{ fov: 38, near: 1, far: 2200, position: DEFAULT_VIEW.position }}
          gl={{ antialias: false, alpha: false, powerPreference: 'high-performance' }}
          onCreated={({ gl, get }) => {
            // development only: the renderer's counters, for measuring draw calls and triangles from the console
            if (process.env.NODE_ENV !== 'production') Object.assign(window, { __scenaGl: gl, __scena3d: get })
          }}
          aria-label="Harta 3D a terenului festivalului"
          role="img"
        >
          <SceneContext.Provider value={ctx}>
            <ContextWatch onLost={setLost} onError={onError} />
            <World assets={assets} notes={notes} filtered={filtered} />
            <CompassProbe refs={compass} />
            {animate && !hidden && <FrameGovernor quality={quality} onSlow={onSlow} onStall={onStall} />}
            <Rig festival={!!control} overhead={overhead} focus={overhead ? null : focus} overviewTick={overviewTick} animate={animate && !overhead} coverPx={focus || overhead ? coverPx : 0} coverRightPx={focus || overhead ? coverRightPx : 0} zoom={zoom} tour={tourCommand} onTourEnd={onTourEnd} nav={nav} />
          </SceneContext.Provider>
        </Canvas>
      </SceneErrorBoundary>
      <Tag ctx={ctx} />
      <CompassOverlay refs={compass} />
      {lost && <p role="status" className="map-chip pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-ctl px-3 py-1.5 text-body">{t('map.lost')}</p>}
    </div>
  )
}

function ContextWatch({ onLost, onError }: { onLost(lost: boolean): void; onError(): void }) {
  const canvas = useThree((s) => s.gl.domElement)
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => watchContext(canvas, (lost) => {
    onLost(lost)
    if (!lost) invalidate()
  }, onError), [canvas, invalidate, onLost, onError])
  return null
}
