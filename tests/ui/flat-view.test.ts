import { describe, expect, it } from 'vitest'
import { boxString, clampBox, fitAspect, flatStep, MAX_FLAT_ZOOM, panBox, parseBox, unitsPerPixel, zoomBox, type Box } from '../../src/components/harta/flat-view'
import { wholeViewBox, zoneViewBox } from '../../src/components/harta/ground-map'

const whole = fitAspect(parseBox(wholeViewBox('festival')), 2.4)
const centre = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 })
const inside = (b: Box) => {
  const c = centre(b)
  expect(c.x).toBeGreaterThanOrEqual(whole.x - 1e-9)
  expect(c.x).toBeLessThanOrEqual(whole.x + whole.w + 1e-9)
  expect(c.y).toBeGreaterThanOrEqual(whole.y - 1e-9)
  expect(c.y).toBeLessThanOrEqual(whole.y + whole.h + 1e-9)
}

describe('the flat map box', () => {
  it('is shaped like the window and keeps its centre', () => {
    const b = parseBox('-16 -28 136 140')
    const f = fitAspect(b, 2)
    expect(f.w / f.h).toBeCloseTo(2, 9)
    expect(centre(f).x).toBeCloseTo(centre(b).x, 9)
    expect(centre(f).y).toBeCloseTo(centre(b).y, 9)
    expect(f.w).toBeGreaterThanOrEqual(b.w)
    expect(f.h).toBeGreaterThanOrEqual(b.h)
    expect(fitAspect(b, Number.NaN)).toEqual(b)
  })
  it('round trips through its text form', () => {
    expect(parseBox(boxString({ x: 1.5, y: -2, w: 30, h: 20 }))).toEqual({ x: 1.5, y: -2, w: 30, h: 20 })
  })
  it('a zone box takes the shape of the window when asked, and the old shape when not', () => {
    const polygon: [number, number][] = [[10, 10], [40, 10], [40, 40], [10, 40]]
    const [, , w1, h1] = zoneViewBox(polygon, 'festival').split(' ').map(Number)
    const [, , w0, h0] = wholeViewBox('festival').split(' ').map(Number)
    expect(w1 / h1).toBeCloseTo(w0 / h0, 1)
    const [, , w2, h2] = zoneViewBox(polygon, 'festival', 0.85, 1, 0, 2.4).split(' ').map(Number)
    expect(w2 / h2).toBeCloseTo(2.4, 1)
  })
})

describe('clampBox', () => {
  it('never wider than the whole sheet and never closer than the maximum zoom', () => {
    expect(clampBox({ x: -999, y: -999, w: 99999, h: 99999 }, whole).w).toBeCloseTo(whole.w, 9)
    expect(clampBox({ x: 0, y: 0, w: 0.001, h: 0.001 }, whole).w).toBeCloseTo(whole.w / MAX_FLAT_ZOOM, 9)
  })
  it('keeps the shape of the whole sheet, and its centre inside it, wherever it is pushed', () => {
    for (const [x, y] of [[9999, 9999], [-9999, -9999], [9999, -9999], [0, 0]]) {
      const b = clampBox({ x, y, w: whole.w / 3, h: whole.h / 3 }, whole)
      expect(b.w / b.h).toBeCloseTo(whole.w / whole.h, 9)
      inside(b)
    }
  })
  it('a box that is already inside comes back as it was (idempotent)', () => {
    const b = clampBox({ x: whole.x + 10, y: whole.y + 5, w: whole.w / 2, h: whole.h / 2 }, whole)
    expect(clampBox(b, whole)).toEqual(b)
  })
  it('numbers that are not numbers fall back to the whole sheet', () => {
    const b = clampBox({ x: Number.NaN, y: Number.NaN, w: Number.NaN, h: Number.NaN }, whole)
    expect(b.w).toBeCloseTo(whole.w, 9)
    inside(b)
  })
})

describe('pan and zoom', () => {
  const half = clampBox({ x: whole.x, y: whole.y, w: whole.w / 2, h: whole.h / 2 }, whole)
  it('panning moves the box by the units and stops at the limits', () => {
    const p = panBox(half, 5, -3, whole)
    expect(p.x).toBeCloseTo(half.x + 5, 9)
    expect(p.y).toBeCloseTo(half.y - 3, 9)
    inside(panBox(half, 1e6, 1e6, whole))
    inside(panBox(half, -1e6, -1e6, whole))
  })
  it('zooming in keeps the point under the pointer under the pointer', () => {
    const anchor = { fx: 0.25, fy: 0.75 }
    const mid = clampBox({ x: whole.x + 30, y: whole.y + 20, w: whole.w / 2, h: whole.h / 2 }, whole)
    const before = { x: mid.x + mid.w * anchor.fx, y: mid.y + mid.h * anchor.fy }
    const z = zoomBox(mid, 2, whole, anchor)
    expect(z.w).toBeCloseTo(mid.w / 2, 9)
    expect({ x: z.x + z.w * anchor.fx, y: z.y + z.h * anchor.fy }.x).toBeCloseTo(before.x, 9)
    expect({ x: z.x + z.w * anchor.fx, y: z.y + z.h * anchor.fy }.y).toBeCloseTo(before.y, 9)
  })
  it('zooming never passes the two ends', () => {
    let b = whole
    for (let i = 0; i < 40; i++) b = zoomBox(b, 1.5, whole)
    expect(b.w).toBeCloseTo(whole.w / MAX_FLAT_ZOOM, 9)
    for (let i = 0; i < 40; i++) b = zoomBox(b, 1 / 1.5, whole)
    expect(b.w).toBeCloseTo(whole.w, 9)
    inside(b)
  })
  it('a factor that is not usable changes nothing', () => {
    expect(zoomBox(half, Number.NaN, whole)).toEqual(clampBox(half, whole))
    expect(zoomBox(half, -2, whole)).toEqual(clampBox(half, whole))
  })
})

describe('pixels and frames', () => {
  it('units per pixel follow the sheet that is fitted, not stretched', () => {
    const b = { x: 0, y: 0, w: 240, h: 100 }
    expect(unitsPerPixel(b, 1200, 500)).toBeCloseTo(0.2, 9)
    expect(unitsPerPixel(b, 1200, 400)).toBeCloseTo(240 / 960, 9)
    expect(unitsPerPixel(b, 0, 0)).toBeGreaterThan(0)
  })
  it('a held arrow moves the box, up is up the sheet, diagonals are not faster, long frames are capped', () => {
    const b = { x: 0, y: 0, w: 100, h: 50 }
    const none = { left: false, right: false, up: false, down: false }
    expect(flatStep(none, b, 0.016)).toEqual({ dx: 0, dy: 0 })
    expect(flatStep({ ...none, up: true }, b, 0.1).dy).toBeLessThan(0)
    expect(flatStep({ ...none, left: true }, b, 0.1).dx).toBeLessThan(0)
    const straight = flatStep({ ...none, right: true }, b, 0.1)
    const diag = flatStep({ ...none, right: true, down: true }, b, 0.1)
    expect(Math.hypot(diag.dx, diag.dy)).toBeCloseTo(Math.abs(straight.dx), 9)
    expect(flatStep({ ...none, right: true }, b, 9).dx).toBeCloseTo(straight.dx, 9)
  })
})
