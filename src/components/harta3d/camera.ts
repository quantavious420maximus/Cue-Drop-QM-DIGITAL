import type { Ground2 } from './coords'
import { GROUND_HALF } from './coords'

export type Vec3 = [number, number, number]
export interface View {
  position: Vec3
  target: Vec3
}

/** What the person can do with the camera. The polar angle is from straight up: the maximum keeps it above the ground and from flipping. */
export const LIMITS = {
  minDistance: 40,
  maxDistance: 330,
  /** Almost straight down: the whole ground seen as a plan, the north kept by the turn the map already has. */
  minPolar: 0.08,
  /** Almost level with the ground: the stages and the crowd seen from the side, still above the grass. */
  maxPolar: 1.42,
  /** The point the camera looks at stays inside this box (half-width on the ground, and a height range). */
  targetHalf: GROUND_HALF + 4,
  /** The decor reaches further than the ground: west to the main road, north to the parking, east to the sea. */
  boundary: { x0: -160, x1: 84, z0: -76, z1: 74 },
  targetMaxY: 10,
} as const

export const distanceOf = (v: View): number => Math.hypot(v.position[0] - v.target[0], v.position[1] - v.target[1], v.position[2] - v.target[2])
/** The angle between straight up and the line from the target to the camera. */
export const polarOf = (v: View): number => Math.acos((v.position[1] - v.target[1]) / distanceOf(v))

/** The vertical field of view of the map camera, in degrees. */
export const FOV = 38
/** How much of the canvas width the perimeter of the festival fills in the overview. */
export const OVERVIEW_FILL = 0.82
/** The perimeter sits this far left of the middle of the canvas (in screen units, -1 to 1), so the sea on the east has room on the right. */
export const OVERVIEW_BIAS = -0.07
/** The overview is looked at from the south, a little from the east, so the sea (east) is on the right; the angle from straight up is the polar one. */
const OVERVIEW_AZIMUTH = 0.2
const OVERVIEW_POLAR = 0.92

/** The size of the canvas the camera must fit, and how much of its left side something covers (the side panel), as a share of its width. */
export interface Frame {
  aspect: number
  fov?: number
  /** Map height in CSS pixels. Used to keep landmarks clear of the layer switcher. */
  height?: number
  coverLeft?: number
  /** The same for the right side (the QM panel while it is open), as a share of the width. */
  coverRight?: number
}
const DEFAULT_FRAME: Frame = { aspect: 1.31 }

/** The free part of the canvas between what covers its left and its right: its half-width (1 is the whole canvas) and where its middle is (-1 to 1, 0 is the canvas's middle). */
function freeBand(frame: Frame): { half: number; middle: number; left: number } {
  const left = Math.min(0.6, Math.max(0, frame.coverLeft ?? 0))
  const right = Math.min(0.6, Math.max(0, frame.coverRight ?? 0))
  return { half: Math.max(0.25, 1 - left - right), middle: left - right, left }
}

const tanHalf = (f: Frame): { v: number; h: number } => {
  const v = Math.tan(((f.fov ?? FOV) * Math.PI) / 360)
  return { v, h: v * f.aspect }
}

/** From the target towards the camera, for an azimuth (around the vertical, 0 = from the south) and a polar angle (from straight up). */
const towardCamera = (azimuth: number, polar: number): Vec3 => [Math.sin(polar) * Math.sin(azimuth), Math.cos(polar), Math.sin(polar) * Math.cos(azimuth)]

/** The right-hand direction on the ground of a camera that looks from `azimuth`. */
const rightOf = (azimuth: number): [number, number] => [Math.cos(azimuth), -Math.sin(azimuth)]

/** The corners of the festival perimeter on the ground (the layout square, in world units). */
const PERIMETER: Vec3[] = [
  [-GROUND_HALF, 0, -GROUND_HALF],
  [GROUND_HALF, 0, -GROUND_HALF],
  [GROUND_HALF, 0, GROUND_HALF],
  [-GROUND_HALF, 0, GROUND_HALF],
]

/** Where points on the ground land on the screen of a camera that looks at `target` from `distance`, as x and y in -1..1 (the edges of the canvas). */
export function project(points: readonly Vec3[], target: Vec3, azimuth: number, polar: number, distance: number, frame: Frame): { x: number; y: number }[] {
  const u = towardCamera(azimuth, polar)
  const pos: Vec3 = [target[0] + u[0] * distance, target[1] + u[1] * distance, target[2] + u[2] * distance]
  const f: Vec3 = [-u[0], -u[1], -u[2]]
  const rl = Math.hypot(f[0], f[2]) || 1
  const r: Vec3 = [-f[2] / rl, 0, f[0] / rl]
  const up: Vec3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]
  const t = tanHalf(frame)
  return points.map((q) => {
    const v: Vec3 = [q[0] - pos[0], q[1] - pos[1], q[2] - pos[2]]
    const depth = v[0] * f[0] + v[1] * f[1] + v[2] * f[2]
    return { x: (v[0] * r[0] + v[1] * r[1] + v[2] * r[2]) / (depth * t.h), y: (v[0] * up[0] + v[1] * up[1] + v[2] * up[2]) / (depth * t.v) }
  })
}

/**
 * The overview for a canvas shape: the camera angle is fixed, and the distance is the one at which the perimeter of the festival spans
 * `OVERVIEW_FILL` of the width (the sea on the right and a slice of the camping and the car parks at the edges stay in the frame). The
 * target is moved along the screen's horizontal so the perimeter is centred. Computed again whenever the canvas changes shape.
 */
export function overviewFor(frame: Frame = DEFAULT_FRAME): View {
  let target: Vec3 = [0, 0, 0]
  let d = 180
  for (let pass = 0; pass < 3; pass++) {
    let lo = 20
    let hi = 1200
    for (let i = 0; i < 40; i++) {
      d = (lo + hi) / 2
      const xs = project(PERIMETER, target, OVERVIEW_AZIMUTH, OVERVIEW_POLAR, d, frame).map((p) => p.x)
      const spread = (Math.max(...xs) - Math.min(...xs)) / 2
      if (spread > OVERVIEW_FILL) lo = d
      else hi = d
    }
    const xs = project(PERIMETER, target, OVERVIEW_AZIMUTH, OVERVIEW_POLAR, d, frame).map((p) => p.x)
    const centre = (Math.max(...xs) + Math.min(...xs)) / 2
    // a screen-width unit at the target is `2 * d * tanH`, half of it per unit of `centre`
    const shift = (centre - OVERVIEW_BIAS) * d * tanHalf(frame).h
    const [rx, rz] = rightOf(OVERVIEW_AZIMUTH)
    target = [target[0] + rx * shift, 0, target[2] + rz * shift]
  }
  const u = towardCamera(OVERVIEW_AZIMUTH, OVERVIEW_POLAR)
  return { target, position: [target[0] + u[0] * d, u[1] * d, target[2] + u[2] * d] }
}

/**
 * Frame the festival inside both axes. The far gate signs need headroom, and
 * the closest gate must clear the bottom controls. Recenter on the ground
 * in camera-relative coordinates so the perspective stays natural.
 */
export function festivalView(frame: Frame): View {
  const az = .095
  const polar = Math.max(.54, Math.min(1.12, .91 + (frame.aspect - 1.47) * .32))
  const u = towardCamera(az, polar)
  const { h, v } = tanHalf(frame)
  const landmarks: Vec3[] = [...PERIMETER, [-58, 10, -59], [47, 13, -39], [56, 10, 52]]
  const { half, middle } = freeBand(frame)
  // The labels sit above the models. The controls are fixed-size even on
  // short laptops, so a percentage-only inset clips the north-west gate.
  const height = Math.max(320, frame.height ?? 620)
  const top = 1 - 2 * Math.max(99 / height, .135)
  const bottom = -1 + 2 * Math.max(49 / height, .075)
  const target: Vec3 = [0, 0, 0]
  let d = 208
  for (let k = 0; k < 10; k++) {
    const points = project(landmarks, target, az, polar, d, frame)
    const xs = points.map(p => p.x), ys = points.map(p => p.y)
    const l = Math.min(...xs), r = Math.max(...xs), b = Math.min(...ys), t = Math.max(...ys)
    const dx = ((l+r)/2 - middle + .035 * half) * d*h
    const dz = ((t+b-top-bottom)/2) * d*v / Math.cos(polar)
    target[0] += dx * Math.cos(az) - dz * Math.sin(az)
    target[2] -= dx * Math.sin(az) + dz * Math.cos(az)
    const fit = Math.max((r-l) / (1.87 * half), (t-b) / (top-bottom))
    d = Math.max(100, Math.min(610, d * (0.32 + .68 * fit)))
  }
  return { target, position: [target[0] + u[0]*d, u[1]*d, target[2] + u[2]*d] }
}

// A tiny tilt keeps north stable at the pole of CameraControls.
export const TOP_POLAR = 0.001

/** Fit both dimensions, including the exit rings, in the uncovered part of the map. */
export function evacuationView(frame: Frame): View {
  const { half, middle } = freeBand(frame)
  const { h, v } = tanHalf(frame)
  const height = (GROUND_HALF + 9) / Math.min(v, h * half)
  const x = -middle * height * h
  return { target: [x, 0, 0], position: [x, height, height * Math.tan(TOP_POLAR)] }
}

/** The establishing shot the camera starts from: higher, wider and turned a little, over the same target as the overview. */
export function introFor(overview: View): View {
  const d = distanceOf(overview) * 1.7
  const u = towardCamera(OVERVIEW_AZIMUTH - 0.45, 0.5)
  return { target: overview.target, position: [overview.target[0] + u[0] * d, overview.target[1] + u[1] * d, overview.target[2] + u[2] * d] }
}

/** The overview and the intro for the shape the canvas has before anything is measured. */
export const DEFAULT_VIEW: View = overviewFor()
export const INTRO_VIEW: View = introFor(DEFAULT_VIEW)

/** Whether a view respects every limit above. */
export function withinLimits(v: View): boolean {
  const d = distanceOf(v)
  const p = polarOf(v)
  const [tx, ty, tz] = v.target
  return d >= LIMITS.minDistance - 1e-6 && d <= LIMITS.maxDistance + 1e-6 && p >= LIMITS.minPolar - 1e-6 && p <= LIMITS.maxPolar + 1e-6 && tx >= LIMITS.boundary.x0 && tx <= LIMITS.boundary.x1 && tz >= LIMITS.boundary.z0 && tz <= LIMITS.boundary.z1 && ty >= 0 && ty <= LIMITS.targetMaxY
}

/**
 * How much of the ground around a kind of place goes in the picture when the camera flies there, as a radius in world units: the place and
 * what stands next to it (a gate and its fast lane, a stage and the front of its crowd). This, not a fixed distance, sets how close the camera is.
 */
const NEIGHBOURHOOD: Record<string, number> = {
  central: 12,
  scena: 13,
  scena_main: 17,
  sector: 18,
  poarta: 9,
  bar: 7,
  stand: 7,
  bloc_sanitar: 7,
  magazin: 7,
  punct_info: 7,
  zona: 16,
}
/** The place and its neighbourhood fill about this share of the part of the canvas the panel leaves free. */
const FREE_FILL = 0.4
const CLOSE_POLAR = 0.95
const CLOSE_AZIMUTH = 0.32

/**
 * The close view of a work point: the camera in front and above, three-quarter. It stands where the place and its neighbourhood fill about
 * 40% of the free width of the canvas (never closer than `LIMITS.minDistance`, never further than the overview), and the look-at point is
 * moved sideways so the place sits in the middle of what the panel leaves free, not behind the panel.
 */
export function cameraTargetFor(kind: string, at: Ground2, main = false, yaw?: number, frame: Frame = DEFAULT_FRAME): View {
  const radius = NEIGHBOURHOOD[kind === 'scena' && main ? 'scena_main' : kind] ?? NEIGHBOURHOOD.bar
  const band = freeBand(frame)
  const t = tanHalf(frame)
  const farthest = distanceOf(overviewFor(frame)) * 0.9
  const stageFront = kind === 'scena' && yaw !== undefined && frame.height !== undefined
  const fill = stageFront ? .66 : FREE_FILL
  const d = Math.max(LIMITS.minDistance, Math.min(farthest, radius / (fill * band.half * t.h)))
  const targetY = stageFront ? 4.5 : kind === 'scena' ? 2.5 : 1.5
  const around = kind === 'scena' && yaw !== undefined ? yaw + (stageFront ? .19 : CLOSE_AZIMUTH) : CLOSE_AZIMUTH
  const [rx, rz] = rightOf(around)
  // the panel covers `cover` of the width on the left: the free part's middle is `cover / 2` of the width to the right of the canvas's middle
  const shift = band.middle * d * t.h
  const clampX = (v: number) => Math.max(LIMITS.boundary.x0, Math.min(LIMITS.boundary.x1, v))
  const clampZ = (v: number) => Math.max(LIMITS.boundary.z0, Math.min(LIMITS.boundary.z1, v))
  const target: Vec3 = [clampX(clampX(at.x) - rx * shift), targetY, clampZ(clampZ(at.z) - rz * shift)]
  // Look below the canopy and along the artist's sight line when a stage is selected.
  const u = towardCamera(around, stageFront ? 1.15 : CLOSE_POLAR)
  return { target, position: [target[0] + u[0] * d, targetY + u[1] * d, target[2] + u[2] * d] }
}

/** A zone opened on its own fills about this share of the part of the canvas the panel leaves free. */
export const ZONE_FILL = 0.85
const ZONE_POLAR = 0.85
const ZONE_AZIMUTH = 0.2

/**
 * The view of a whole zone: the camera looks down at the outline from a little south of east, at the distance where the outline's larger
 * extent (across or up the screen) reaches `ZONE_FILL` of the free part of the canvas, with the zone centred in that part (not behind the
 * side panel). Never closer than `LIMITS.minDistance` (a small zone then fills less) and never further than the overview.
 */
export function cameraFitZone(polygon: readonly Ground2[], frame: Frame = DEFAULT_FRAME): View {
  const band = freeBand(frame)
  const freeHalf = band.half
  const t = tanHalf(frame)
  const pts: Vec3[] = polygon.map((p) => [p.x, 0, p.z])
  const [rx, rz] = rightOf(ZONE_AZIMUTH)
  const forward: [number, number] = [-Math.sin(ZONE_AZIMUTH), -Math.cos(ZONE_AZIMUTH)]
  const farthest = distanceOf(overviewFor(frame)) * 0.9
  const clampX = (v: number) => Math.max(LIMITS.boundary.x0, Math.min(LIMITS.boundary.x1, v))
  const clampZ = (v: number) => Math.max(LIMITS.boundary.z0, Math.min(LIMITS.boundary.z1, v))
  let target: Vec3 = [polygon.reduce((n, p) => n + p.x, 0) / Math.max(1, polygon.length), 0, polygon.reduce((n, p) => n + p.z, 0) / Math.max(1, polygon.length)]
  let d = 120
  for (let pass = 0; pass < 5; pass++) {
    let lo = 5
    let hi = 1500
    for (let i = 0; i < 40; i++) {
      d = (lo + hi) / 2
      const p = project(pts, target, ZONE_AZIMUTH, ZONE_POLAR, d, frame)
      const xs = p.map((q) => q.x)
      const ys = p.map((q) => q.y)
      const across = (Math.max(...xs) - Math.min(...xs)) / 2 / freeHalf
      const up = (Math.max(...ys) - Math.min(...ys)) / 2
      if (Math.max(across, up) > ZONE_FILL) lo = d
      else hi = d
    }
    d = Math.max(LIMITS.minDistance, Math.min(farthest, d))
    const p = project(pts, target, ZONE_AZIMUTH, ZONE_POLAR, d, frame)
    const xs = p.map((q) => q.x)
    const ys = p.map((q) => q.y)
    const cx = (Math.max(...xs) + Math.min(...xs)) / 2
    const cy = (Math.max(...ys) + Math.min(...ys)) / 2
    const across = ((cx - band.middle) * d * t.h)
    const up = (cy * d * t.v) / Math.cos(ZONE_POLAR)
    target = [clampX(target[0] + rx * across + forward[0] * up), 0, clampZ(target[2] + rz * across + forward[1] * up)]
  }
  const u = towardCamera(ZONE_AZIMUTH, ZONE_POLAR)
  const y = 1.5
  return { target: [target[0], y, target[2]], position: [target[0] + u[0] * d, y + u[1] * d, target[2] + u[2] * d] }
}

/**
 * Where a person may move the point the camera looks at (arrows, WASD, a drag): the festival ground and a margin all round, so the
 * edge of the ground can be centred but the map can never be pushed out of the frame. The decor beyond the margin stays reachable by
 * zooming out. A flight to a place is clamped to the wider `LIMITS.boundary`, which every place of the ground sits well inside.
 */
export const PAN_MARGIN = 14
export const PAN_BOX = { x0: -GROUND_HALF - PAN_MARGIN, x1: GROUND_HALF + PAN_MARGIN, z0: -GROUND_HALF - PAN_MARGIN, z1: GROUND_HALF + PAN_MARGIN } as const

const clampTo = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v)

/** The target put inside `PAN_BOX` (and the height range). A value that is not a number counts as the middle of the ground. */
export function clampTarget(t: Vec3): Vec3 {
  const ok = (v: number): number => (Number.isFinite(v) ? v : 0)
  return [clampTo(ok(t[0]), PAN_BOX.x0, PAN_BOX.x1), clampTo(ok(t[1]), 0, LIMITS.targetMaxY), clampTo(ok(t[2]), PAN_BOX.z0, PAN_BOX.z1)]
}

/**
 * A view put inside every limit a person has: the distance between the minimum and `maxDistance`, the polar angle between its bounds, the
 * target inside `PAN_BOX`. A view that already respects them comes back unchanged (the clamp is idempotent). Pure.
 */
export function clampView(v: View, maxDistance: number = LIMITS.maxDistance): View {
  const target = clampTarget(v.target)
  const off: Vec3 = [v.position[0] - v.target[0], v.position[1] - v.target[1], v.position[2] - v.target[2]]
  const raw = Math.hypot(off[0], off[1], off[2])
  const d = clampTo(Number.isFinite(raw) && raw > 0 ? raw : LIMITS.minDistance, LIMITS.minDistance, maxDistance)
  const polar = clampTo(raw > 0 ? Math.acos(clampTo(off[1] / raw, -1, 1)) : LIMITS.minPolar, LIMITS.minPolar, LIMITS.maxPolar)
  const azimuth = Math.atan2(off[0], off[2])
  const u = towardCamera(azimuth, polar)
  return { target, position: [target[0] + u[0] * d, target[1] + u[1] * d, target[2] + u[2] * d] }
}

/** How fast the camera turns around the look-at point while a turn is held, in radians a second: a full turn in about six seconds. */
export const TURN_SPEED = 1.05
/** How fast it tilts while a tilt is held, in radians a second: from above to the side in about two seconds. */
export const TILT_SPEED = 0.65
/** A two-finger sideways swipe on a trackpad turns the map by this many radians per wheel unit. */
export const SWIPE_TURN = 0.0042

/**
 * The turn and the tilt of one frame for the turns held, as the two angles `CameraControls.rotate` takes: azimuth (positive turns the
 * camera to the left around the look-at point, so the map turns to the right under it) and polar (positive tilts towards the side).
 * Opposite turns cancel. A frame longer than `MAX_STEP_SECONDS` counts as that long.
 */
export function turnStep(keys: PanKeys, dt: number): { azimuth: number; polar: number } {
  const t = Math.min(Math.max(dt, 0), MAX_STEP_SECONDS)
  const az = (keys.left ? 1 : 0) - (keys.right ? 1 : 0)
  const pol = (keys.down ? 1 : 0) - (keys.up ? 1 : 0)
  return { azimuth: az * TURN_SPEED * t, polar: pol * TILT_SPEED * t }
}

/** Which of the four arrows are held (keys on the keyboard or the buttons of the on-screen pad). */
export interface PanKeys {
  left: boolean
  right: boolean
  up: boolean
  down: boolean
}

/** How fast the look-at point moves while a direction is held, as a share of the camera distance per second: close in it is slow and precise, far out it crosses the ground in a couple of seconds. */
export const PAN_SPEED = 0.5
/** A frame longer than this counts as this long (a hidden tab must not throw the view across the ground). */
const MAX_STEP_SECONDS = 0.1

/**
 * The ground movement of the look-at point for one frame, written into `out` (no allocation: it runs in the render loop). `azimuth` is
 * the camera's turn around the vertical axis (0 = looking north from the south): up is away from the camera, right is to its right, so
 * the arrows mean the same thing on the screen however the map is turned. Opposite keys cancel; a diagonal is not faster.
 */
export function panStepInto(out: { x: number; z: number }, keys: PanKeys, azimuth: number, distance: number, dt: number, speed: number = PAN_SPEED): void {
  const fwd = (keys.up ? 1 : 0) - (keys.down ? 1 : 0)
  const side = (keys.right ? 1 : 0) - (keys.left ? 1 : 0)
  if (fwd === 0 && side === 0) {
    out.x = 0
    out.z = 0
    return
  }
  const norm = fwd !== 0 && side !== 0 ? Math.SQRT1_2 : 1
  const len = distance * speed * Math.min(Math.max(dt, 0), MAX_STEP_SECONDS) * norm
  const sa = Math.sin(azimuth)
  const ca = Math.cos(azimuth)
  // forward on the ground is away from the camera: (-sin a, -cos a); right is (cos a, -sin a)
  out.x = (-sa * fwd + ca * side) * len
  out.z = (-ca * fwd - sa * side) * len
}
