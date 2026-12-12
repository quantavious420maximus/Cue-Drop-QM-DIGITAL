'use client'

import { CameraControls, CameraControlsImpl } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { Box3, MathUtils, Vector3, type PerspectiveCamera } from 'three'
import { cameraFitZone, cameraTargetFor, distanceOf, evacuationView, TOP_POLAR, FOV, festivalView, introFor, LIMITS, overviewFor, PAN_BOX, panStepInto, SWIPE_TURN, turnStep, type Frame, type PanKeys, type View } from './camera'
import type { Ground2 } from './coords'
import { wheelStep, wheelZooms } from '../control/map-screen'
import { followLive, isStopped, stopFollowing } from './follow-store'

export interface Focus {
  id: string
  kind: string
  x: number
  z: number
  main: boolean
  /** The turn of the place: for a stage, the side its front looks at. */
  yaw: number
  /** For a whole zone: its outline in world units. The camera then frames the outline instead of flying to a point. */
  fit?: Ground2[]
}

/** A step of the + and - buttons: `n` goes up by one at each press, `dir` is 1 to come closer and -1 to go away. */
export interface ZoomCommand {
  n: number
  dir: 1 | -1
}

/**
 * What the page tells the camera without a re-render: the arrows that are held (the keyboard and the on-screen pad write them) and whether a
 * plain wheel zooms (the map has the focus, or is in full screen). Read in event handlers and frame callbacks.
 */
export interface MapNav {
  keys: PanKeys
  /** The turns held (Q, E, shift with the arrows, the rotation buttons): left and right turn the map, up and down tilt it. */
  turn?: PanKeys
  wheel: boolean
}

/** The cinematic tour: `n` goes up by one to start it, `cancel` goes up by one to stop it. `stops` are the places it visits, in order. */
export interface TourCommand {
  n: number
  cancel: number
  stops: { kind: string; x: number; z: number; main: boolean; yaw: number }[]
}

const { ACTION } = CameraControlsImpl
/** Each leg of the tour: the flight and the pause at the place. About twenty seconds for the four legs and the way back. */
const TOUR_FLY = 3.3
const TOUR_HOLD = 1.7
/** The establishing move lasts this long, in seconds. */
const INTRO_SECONDS = 2
/** The overview is the furthest the camera may go, plus a little air. */
const MAX_OVER_OVERVIEW = 1.12

/** Set once the establishing move has played on this page load: coming back to the map inside the app does not replay it. */
let introPlayed = false

const easeInOutCubic = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const lerp3 = (a: View['position'], b: View['position'], k: number): View['position'] => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]

/**
 * The camera. On the first load a two second, eased move from a high wide shot into the overview. After that: drag with the left button or
 * one finger to move over the ground, the right button (or two fingers) to turn it; the arrows and W A S D move it while they are held;
 * zoom with the + and - buttons, a pinch, ctrl or cmd and the wheel, or a plain wheel when the map has the focus or is in full screen (otherwise
 * the page scrolls); the distance and the look-at point are clamped (`PAN_BOX`: the ground and a margin). The overview fits the festival perimeter to the width of the canvas and is computed again when the canvas
 * changes shape. A flight to a place stops where it and its neighbourhood fill about 40% of the part of the canvas the side panel leaves free,
 * with the place centred in that part. A very slow drift while nothing is going on.
 */
export function Rig({ festival = false, focus, overviewTick, animate, coverPx = 0, coverRightPx = 0, zoom, tour, onTourEnd, nav, overhead = false, follow = true }: { festival?: boolean; focus: Focus | null; overviewTick: number; animate: boolean; coverPx?: number; coverRightPx?: number; zoom?: ZoomCommand; tour?: TourCommand; onTourEnd?: () => void; nav?: MapNav; overhead?: boolean; follow?: boolean }) {
  const controls = useRef<CameraControlsImpl>(null)
  const gl = useThree((s) => s.gl)
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const size = useThree((s) => s.size)
  // scratch space for the held arrows, made once: the render loop allocates nothing
  const scratch = useRef({ target: new Vector3(), pos: new Vector3(), step: { x: 0, z: 0 } })
  const navRef = useRef(nav)
  useEffect(() => {
    navRef.current = nav
  })
  const flags = useRef({ started: false, introDone: false, interacting: false, moved: false, last: 0, cancelled: false, intro: null as null | { t: number; from: View; to: View }, zoomSeen: 0, tourSeen: 0, cancelSeen: 0, tour: null as null | { t: number; views: View[]; legs: number }, parallax: [0, 0] as [number, number], following: null as string | null, returnAt: 0 })
  const id = focus?.id ?? null
  const kind = focus?.kind ?? ''
  const x = focus?.x ?? 0
  const z = focus?.z ?? 0
  const main = focus?.main ?? false
  const yaw = focus?.yaw
  const fit = focus?.fit

  // the shape of the canvas, read by the effects below without making them run again at every resize
  const frame = useRef<Frame>({ aspect: 1.31 })
  // set before the effects below run, so they see the canvas as it is now
  useEffect(() => {
    frame.current = { aspect: size.width / Math.max(1, size.height), height: festival ? size.height : undefined, fov: camera.fov ?? FOV, coverLeft: coverPx / Math.max(1, size.width), coverRight: coverRightPx / Math.max(1, size.width) }
  })
  const overview = (): View => overhead ? evacuationView(frame.current) : festival ? festivalView(frame.current) : overviewFor({ ...frame.current, aspect: Math.min(frame.current.aspect, 1.95), coverLeft: 0 })

  useEffect(() => {
    const c = controls.current
    if (!c) return
    const f = flags.current
    f.cancelled = false
    const view = (): View => (id === null ? overview() : fit ? cameraFitZone(fit, frame.current) : cameraTargetFor(kind, { x, z }, main, yaw, frame.current))
    c.minPolarAngle = overhead ? TOP_POLAR : LIMITS.minPolar
    c.maxPolarAngle = overhead ? TOP_POLAR : LIMITS.maxPolar
    c.mouseButtons.left = overhead ? ACTION.TRUCK : ACTION.SCREEN_PAN
    c.mouseButtons.right = overhead ? ACTION.NONE : ACTION.ROTATE
    c.touches.one = overhead ? ACTION.TOUCH_TRUCK : ACTION.TOUCH_SCREEN_PAN
    c.touches.two = overhead ? ACTION.TOUCH_DOLLY_TRUCK : ACTION.TOUCH_DOLLY_ROTATE
    if (overhead) {
      if (f.tour) onTourEnd?.()
      f.tour = null
      f.intro = null
      f.introDone = true
      f.following = null
      f.returnAt = 0
      gl.domElement.removeAttribute('data-following')
      c.enabled = true
      c.stop()
    }
    c.maxDistance = distanceOf(overview()) * MAX_OVER_OVERVIEW
    if (!f.started) {
      f.started = true
      c.minDistance = LIMITS.minDistance
      c.dollyToCursor = false
      c.draggingSmoothTime = 0.2
      c.azimuthRotateSpeed = 0.55
      c.polarRotateSpeed = 0.55
      c.dollySpeed = 0.7
      // left drag moves over the ground (up the screen is away from the camera), right drag turns the map; the wheel is handled below so the page can keep it
      c.mouseButtons.middle = ACTION.NONE
      c.mouseButtons.wheel = ACTION.NONE
      c.touches.three = ACTION.NONE
      c.setBoundary(new Box3(new Vector3(PAN_BOX.x0, 0, PAN_BOX.z0), new Vector3(PAN_BOX.x1, LIMITS.targetMaxY, PAN_BOX.z1)))
      c.smoothTime = 0.45
      if (!festival && animate && id === null && !introPlayed) {
        introPlayed = true
        const to = overview()
        const from = introFor(to)
        c.enabled = false
        c.maxDistance = 4000
        void c.setLookAt(...from.position, ...from.target, false)
        f.intro = { t: 0, from, to }
        return
      }
      f.introDone = true
      const v = view()
      void c.setLookAt(...v.position, ...v.target, false)
      return
    }
    if (!f.introDone) return
    f.moved = false
    const v = view()
    c.smoothTime = 0.75
    void c.setLookAt(...v.position, ...v.target, animate).then(() => {
      if (!f.cancelled) c.smoothTime = 0.45
    })
    return () => {
      f.cancelled = true
    }
    // `fit` is a new array only when the zone is another one: the id says it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, kind, x, z, main, yaw, overviewTick, animate, coverPx, coverRightPx, overhead])

  // the canvas changed shape: the overview is computed again, and the furthest distance with it
  useEffect(() => {
    const c = controls.current
    const f = flags.current
    if (!c || !f.introDone) return
    const o = overview()
    c.maxDistance = distanceOf(o) * MAX_OVER_OVERVIEW
    if (!f.moved && (id === null || festival)) {
      const v = id === null ? o : fit ? cameraFitZone(fit, frame.current) : cameraTargetFor(kind, { x, z }, main, yaw, frame.current)
      void c.setLookAt(...v.position, ...v.target, false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.width, size.height])

  // the tour: the camera flies gate, main stage, food court, second stage, and back to where it was; any press or the button ends it
  const stopTour = (): void => {
    const c = controls.current
    const f = flags.current
    if (!f.tour) return
    f.tour = null
    if (c) {
      c.enabled = true
      const v = id === null ? overview() : fit ? cameraFitZone(fit, frame.current) : cameraTargetFor(kind, { x, z }, main, yaw, frame.current)
      c.smoothTime = 0.75
      void c.setLookAt(...v.position, ...v.target, animate)
    }
    onTourEnd?.()
  }
  useEffect(() => {
    const c = controls.current
    const f = flags.current
    if (overhead && tour) f.tourSeen = tour.n
    if (!c || !tour || tour.n === f.tourSeen || !animate || !f.introDone) return
    f.tourSeen = tour.n
    const here: View = { position: [camera.position.x, camera.position.y, camera.position.z], target: [c.getTarget(new Vector3()).x, c.getTarget(new Vector3()).y, c.getTarget(new Vector3()).z] }
    const views = [here, ...tour.stops.map((s) => cameraTargetFor(s.kind, { x: s.x, z: s.z }, s.main, s.yaw, frame.current)), overview()]
    c.enabled = false
    f.tour = { t: 0, views, legs: views.length - 1 }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tour?.n, animate, overhead])
  useEffect(() => {
    const f = flags.current
    if (!tour || tour.cancel === f.cancelSeen) return
    f.cancelSeen = tour.cancel
    stopTour()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tour?.cancel])
  useEffect(() => {
    const el = gl.domElement
    const press = () => stopTour()
    el.addEventListener('pointerdown', press)
    return () => el.removeEventListener('pointerdown', press)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, id, onTourEnd])

  // the + and - buttons
  useEffect(() => {
    const c = controls.current
    const f = flags.current
    if (!c || !zoom || zoom.n === f.zoomSeen) return
    f.zoomSeen = zoom.n
    f.last = performance.now()
    void c.dollyTo(MathUtils.clamp(c.distance * (zoom.dir > 0 ? 0.74 : 1.35), c.minDistance, c.maxDistance), animate)
  }, [zoom, animate])

  // ctrl or cmd and the wheel (and a trackpad pinch, which the browser reports as a ctrl wheel) zoom, and so does a plain wheel while the map has the focus or is in full screen; otherwise the wheel is left to the page
  useEffect(() => {
    const el = gl.domElement
    const onWheel = (e: WheelEvent) => {
      flags.current.last = performance.now()
      if (!wheelZooms({ ctrl: e.ctrlKey, meta: e.metaKey, focused: navRef.current?.wheel ?? false, full: false })) return
      const c = controls.current
      if (!c || !flags.current.introDone) return
      e.preventDefault()
      // a two-finger sideways swipe on a trackpad (the map has the focus) turns the map instead of zooming it; the overhead plan keeps its north
      if (!e.ctrlKey && !e.metaKey && navRef.current?.wheel && Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.2) {
        if (!overhead) {
          stopTour()
          void c.rotate(Math.max(-40, Math.min(40, e.deltaX)) * SWIPE_TURN, 0, false)
        }
        return
      }
      // a plain wheel (the map has the focus, or is in full screen) is about 11 percent a notch; ctrl and the wheel (a pinch) stays firm per unit, so it follows the gesture
      const step = wheelStep(e.deltaY, e.ctrlKey || e.metaKey)
      void c.dollyTo(MathUtils.clamp(c.distance * Math.exp(step), c.minDistance, c.maxDistance), animate)
    }
    const touch = () => {
      flags.current.last = performance.now()
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('pointerdown', touch)
    return () => {
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('pointerdown', touch)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, animate, overhead])

  // without a mouse: shift or option held, a press and drag (one finger on a trackpad) turns and tilts the map instead of moving it
  useEffect(() => {
    if (overhead) return
    const c = controls.current
    if (!c) return
    const apply = (on: boolean) => {
      c.mouseButtons.left = on ? ACTION.ROTATE : ACTION.SCREEN_PAN
      gl.domElement.style.cursor = on ? 'grab' : ''
    }
    const down = (e: KeyboardEvent) => {
      if (e.key === 'Shift' || e.key === 'Alt') apply(true)
    }
    const up = (e: KeyboardEvent) => {
      if (e.key === 'Shift' || e.key === 'Alt') apply(e.shiftKey || e.altKey)
    }
    const reset = () => apply(false)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', reset)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', reset)
      reset()
    }
  }, [gl, overhead])

  useFrame((s, dt) => {
    const c = controls.current
    const f = flags.current
    if (!c) return
    if (f.intro) {
      f.intro.t = Math.min(1, f.intro.t + dt / INTRO_SECONDS)
      const k = easeInOutCubic(f.intro.t)
      const p = lerp3(f.intro.from.position, f.intro.to.position, k)
      const t = lerp3(f.intro.from.target, f.intro.to.target, k)
      void c.setLookAt(...p, ...t, false)
      if (f.intro.t >= 1) {
        f.intro = null
        const o = overview()
        c.maxDistance = distanceOf(o) * MAX_OVER_OVERVIEW
        c.enabled = true
        f.introDone = true
      }
      return
    }
    const held = navRef.current?.keys
    const turns = navRef.current?.turn
    const turning = !overhead && !!turns && (turns.left || turns.right || turns.up || turns.down)
    const moving = (!!held && (held.left || held.right || held.up || held.down)) || turning
    if (f.tour) {
      // a held arrow ends the tour, as a press on the map does
      if (moving) {
        stopTour()
        return
      }
      const tr = f.tour
      const legSeconds = TOUR_FLY + TOUR_HOLD
      tr.t += dt
      const leg = Math.min(tr.legs - 1, Math.floor(tr.t / legSeconds))
      const within = tr.t - leg * legSeconds
      const k = easeInOutCubic(Math.min(1, within / TOUR_FLY))
      const a = tr.views[leg]
      const b = tr.views[leg + 1]
      void c.setLookAt(...lerp3(a.position, b.position, k), ...lerp3(a.target, b.target, k), false)
      if (tr.t >= tr.legs * legSeconds - TOUR_HOLD) stopTour()
      return
    }
    // the people Event Control just sent: the camera goes with them, smoothly, until the last one arrives; a press on the map stops it for that group
    const g = followLive.group
    if (follow && animate && f.introDone && g && !isStopped(g.key) && !moving) {
      const sc = scratch.current
      const v = cameraTargetFor('urmarire', { x: g.x, z: g.z }, false, undefined, frame.current)
      const k = Math.min(1, dt * 2.2)
      c.getTarget(sc.target, false)
      const p = c.getPosition(sc.pos, false)
      void c.setLookAt(p.x + (v.position[0] - p.x) * k, p.y + (v.position[1] - p.y) * k, p.z + (v.position[2] - p.z) * k, sc.target.x + (v.target[0] - sc.target.x) * k, sc.target.y + (v.target[1] - sc.target.y) * k, sc.target.z + (v.target[2] - sc.target.z) * k, false)
      f.following = g.key
      f.returnAt = 0
      f.last = performance.now()
      s.gl.domElement.setAttribute('data-following', g.key)
      // the last group followed stays written, for anyone who looks from outside (the browser tests) after the group has arrived
      s.gl.domElement.setAttribute('data-followed', g.key)
      return
    }
    if (f.following !== null) {
      // they arrived (or the person took the camera): a moment on the spot, then back to where the map was
      if (f.returnAt === 0) f.returnAt = performance.now() + (g && isStopped(g.key) ? 0 : 1600)
      if (performance.now() >= f.returnAt) {
        f.following = null
        f.returnAt = 0
        s.gl.domElement.removeAttribute('data-following')
        if (!f.interacting) {
          const back = id === null ? overview() : fit ? cameraFitZone(fit, frame.current) : cameraTargetFor(kind, { x, z }, main, yaw, frame.current)
          c.smoothTime = 0.75
          void c.setLookAt(...back.position, ...back.target, true)
        }
      }
    }
    // the turns held (Q, E, shift with the arrows, the rotation buttons): the camera goes round the look-at point and tilts, within the polar limits
    if (turning && turns && f.introDone) {
      const step = turnStep(turns, dt)
      void c.rotate(step.azimuth, step.polar, false)
      // the slight lean towards the pointer starts again from here, so it does not pull the turn back
      f.parallax = [0, 0]
    }
    // the arrows held (keyboard or pad): the look-at point moves over the ground, clamped by the boundary set above
    if (moving && held && f.introDone) {
      const sc = scratch.current
      panStepInto(sc.step, held, c.azimuthAngle, c.distance, dt)
      c.getTarget(sc.target, false)
      void c.moveTo(sc.target.x + sc.step.x, sc.target.y, sc.target.z + sc.step.z, false)
      f.last = performance.now()
      f.moved = true
      return
    }
    if (overhead) return
    // a slight parallax while the pointer moves over the map at rest: the view leans a little towards it
    if (!festival && animate && f.introDone && !f.interacting && performance.now() - f.last > 900) {
      const want: [number, number] = [-s.pointer.x * 0.05, s.pointer.y * 0.02]
      const dAz = (want[0] - f.parallax[0]) * Math.min(1, dt * 2.5)
      const dPol = (want[1] - f.parallax[1]) * Math.min(1, dt * 2.5)
      f.parallax = [f.parallax[0] + dAz, f.parallax[1] + dPol]
      if (Math.abs(dAz) + Math.abs(dPol) > 1e-5) void c.rotate(dAz, dPol, false)
    }
    if (festival || !animate || !f.introDone || id !== null || f.interacting) return
    if (performance.now() - f.last < 7000) return
    // a slow sway of about a fifth of a radian each way, never a full turn
    void c.rotate(0.012 * Math.cos(s.clock.elapsedTime * 0.06) * dt, 0, false)
  })

  return (
    <CameraControls
      ref={controls}
      makeDefault
      onStart={() => {
        flags.current.interacting = true
        flags.current.moved = true
        // taking the camera by hand stops following the people on the way
        const following = flags.current.following
        if (following) stopFollowing(following)
      }}
      onEnd={() => {
        flags.current.interacting = false
        flags.current.last = performance.now()
      }}
    />
  )
}

