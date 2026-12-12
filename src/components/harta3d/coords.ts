/**
 * The one place where the 0 to 100 square of the layout (`x` to the right, `z` towards the bottom of the top view) becomes world units
 * of the 3D scene. Everything that stands on the ground asks this function, so moving or renaming a work point needs no code change.
 */
export const WORLD_SIZE = 120
export const GROUND_HALF = WORLD_SIZE / 2

export const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v)

/** A coordinate of the layout, kept inside the square (a value that is not a number counts as the middle). */
export const clampLayout = (v: number): number => (Number.isFinite(v) ? clamp(v, 0, 100) : 50)

export interface Ground2 {
  x: number
  z: number
}

/** Layout `(x, z)` in 0..100 to world `(x, z)`: the centre of the layout is the origin, +z is towards the viewer. Values outside the square are clamped to its edge. */
export function toWorld(x: number, z: number): Ground2 {
  return { x: (clampLayout(x) / 100 - 0.5) * WORLD_SIZE, z: (clampLayout(z) / 100 - 0.5) * WORLD_SIZE }
}

/** Layout `(x, z)` to world `(x, z)` without keeping it inside the square: for the decor around the ground (the sea, the railway, the camping). */
export const toWorldFree = (x: number, z: number): Ground2 => ({ x: (x / 100 - 0.5) * WORLD_SIZE, z: (z / 100 - 0.5) * WORLD_SIZE })

/** The turn of a stage (around the vertical axis) that makes its front look the way the layout says. */
export const FACING_YAW: Record<'n' | 's' | 'e' | 'w' | 'sw', number> = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2, sw: -0.61 }

/** The turn (around the vertical axis) that makes the local +z of a thing look at the middle of the ground. */
export function yawToCentre(p: Ground2): number {
  return Math.hypot(p.x, p.z) < 1 ? 0 : Math.atan2(-p.x, -p.z)
}

/** A small, fast, seeded random source: the same seed gives the same sequence on every machine. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A number from a text, for seeding. */
export function hashText(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}
