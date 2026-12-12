/**
 * The flat map's own movement: the part of the sheet that is shown is a box in layout units (an SVG `viewBox`). Everything here is pure:
 * the box is shaped like the window, moved, zoomed and kept inside limits so the sheet can never be lost out of the frame.
 */
export interface Box {
  x: number
  y: number
  w: number
  h: number
}

export const parseBox = (viewBox: string): Box => {
  const [x, y, w, h] = viewBox.split(' ').map(Number)
  return { x, y, w, h }
}
export const boxString = (b: Box): string => `${b.x.toFixed(2)} ${b.y.toFixed(2)} ${b.w.toFixed(2)} ${b.h.toFixed(2)}`

/** The box widened (or heightened) around its centre to the shape of the window, so the sheet fills it instead of leaving bands. */
export function fitAspect(b: Box, aspect: number): Box {
  if (!Number.isFinite(aspect) || aspect <= 0) return b
  const cx = b.x + b.w / 2
  const cy = b.y + b.h / 2
  const w = Math.max(b.w, b.h * aspect)
  const h = w / aspect
  return { x: cx - w / 2, y: cy - h / 2, w, h }
}

/** The closest the flat map may come: the whole sheet's width divided by this. */
export const MAX_FLAT_ZOOM = 8

const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v)

/**
 * The box kept inside the limits of a sheet (`whole` is the box of the whole ground, already shaped like the window): never wider than the
 * whole, never closer than `MAX_FLAT_ZOOM`, same shape as the whole, and its centre never outside the whole, so some of the ground is always in the frame.
 */
export function clampBox(b: Box, whole: Box): Box {
  const aspect = whole.w / whole.h
  const w = clamp(Number.isFinite(b.w) && b.w > 0 ? b.w : whole.w, whole.w / MAX_FLAT_ZOOM, whole.w)
  const h = w / aspect
  const cx = clamp(Number.isFinite(b.x + b.w / 2) ? b.x + b.w / 2 : whole.x + whole.w / 2, whole.x, whole.x + whole.w)
  const cy = clamp(Number.isFinite(b.y + b.h / 2) ? b.y + b.h / 2 : whole.y + whole.h / 2, whole.y, whole.y + whole.h)
  return { x: cx - w / 2, y: cy - h / 2, w, h }
}

/** The box moved by a number of layout units, kept inside the limits. */
export const panBox = (b: Box, dx: number, dy: number, whole: Box): Box => clampBox({ ...b, x: b.x + dx, y: b.y + dy }, whole)

/**
 * The box zoomed by `factor` (above 1 comes closer) around a point of the window given as a share of its width and height (0 to 1): the
 * layout point under it stays under it. Without a point it zooms around the middle.
 */
export function zoomBox(b: Box, factor: number, whole: Box, anchor: { fx: number; fy: number } = { fx: 0.5, fy: 0.5 }): Box {
  const k = Number.isFinite(factor) && factor > 0 ? factor : 1
  const w = b.w / k
  const h = b.h / k
  const px = b.x + b.w * anchor.fx
  const py = b.y + b.h * anchor.fy
  return clampBox({ x: px - w * anchor.fx, y: py - h * anchor.fy, w, h }, whole)
}

/** How many layout units one pixel of the window covers, for a box drawn in a window of this size (the sheet is fitted, not stretched). */
export const unitsPerPixel = (b: Box, width: number, height: number): number => b.w / Math.max(1, Math.min(width, (height * b.w) / b.h))

/** One frame of a held arrow: the layout units to move, in the direction the screen shows (up is up the sheet). */
export function flatStep(keys: { left: boolean; right: boolean; up: boolean; down: boolean }, b: Box, dt: number, speed = 0.5): { dx: number; dy: number } {
  const fx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0)
  const fy = (keys.down ? 1 : 0) - (keys.up ? 1 : 0)
  if (fx === 0 && fy === 0) return { dx: 0, dy: 0 }
  const norm = fx !== 0 && fy !== 0 ? Math.SQRT1_2 : 1
  const len = b.w * speed * Math.min(Math.max(dt, 0), 0.1) * norm
  return { dx: fx * len, dy: fy * len }
}
