import { describe, expect, it } from 'vitest'
import { clampTarget, clampView, DEFAULT_VIEW, distanceOf, LIMITS, overviewFor, PAN_BOX, PAN_MARGIN, PAN_SPEED, panStepInto, polarOf, type PanKeys, type View, cameraFitZone, cameraTargetFor } from '../../src/components/harta3d/camera'
import { GROUND_HALF } from '../../src/components/harta3d/coords'

const none: PanKeys = { left: false, right: false, up: false, down: false }
const step = (keys: Partial<PanKeys>, azimuth = 0, distance = 100, dt = 0.016) => {
  const out = { x: 99, z: 99 }
  panStepInto(out, { ...none, ...keys }, azimuth, distance, dt)
  return out
}

describe('limits of the look-at point', () => {
  it('the box is the ground and a margin, so its edge can be centred but not left behind', () => {
    expect(PAN_BOX.x1).toBe(GROUND_HALF + PAN_MARGIN)
    expect(PAN_BOX.x0).toBe(-GROUND_HALF - PAN_MARGIN)
    expect(clampTarget([500, 40, -500])).toEqual([PAN_BOX.x1, LIMITS.targetMaxY, PAN_BOX.z0])
    expect(clampTarget([-500, -3, 500])).toEqual([PAN_BOX.x0, 0, PAN_BOX.z1])
    expect(clampTarget([10, 2, -10])).toEqual([10, 2, -10])
  })
  it('a value that is not a number counts as the middle of the ground', () => {
    expect(clampTarget([Number.NaN, Number.NaN, Number.POSITIVE_INFINITY])[0]).toBe(0)
    expect(clampTarget([Number.NaN, 0, Number.NaN])).toEqual([0, 0, 0])
  })
  it('every overview, zone view and place view is already inside the box: the box never fights a flight', () => {
    for (const aspect of [0.9, 1.31, 1.6, 2.2, 2.7]) {
      const o = overviewFor({ aspect })
      expect(clampTarget(o.target)).toEqual(o.target)
    }
    const zone = [{ x: -50, z: -50 }, { x: 50, z: -50 }, { x: 50, z: 50 }, { x: -50, z: 50 }]
    expect(clampTarget(cameraFitZone(zone, { aspect: 1.6 }).target)).toEqual(cameraFitZone(zone, { aspect: 1.6 }).target)
    const gate = cameraTargetFor('poarta', { x: 58, z: 58 })
    expect(clampTarget(gate.target)).toEqual(gate.target)
  })
})

describe('clampView', () => {
  const cases: View[] = [
    DEFAULT_VIEW,
    { target: [900, 0, 900], position: [900, 50, 1000] },
    { target: [0, 0, 0], position: [0, 5000, 1] },
    { target: [0, 0, 0], position: [0, 0.1, 3000] },
    { target: [0, 0, 0], position: [0, 1, 0] },
    { target: [-300, 30, 20], position: [-290, 31, 25] },
  ]
  it('puts any view inside every limit', () => {
    for (const v of cases) {
      const c = clampView(v)
      expect(distanceOf(c)).toBeGreaterThanOrEqual(LIMITS.minDistance - 1e-6)
      expect(distanceOf(c)).toBeLessThanOrEqual(LIMITS.maxDistance + 1e-6)
      expect(polarOf(c)).toBeGreaterThanOrEqual(LIMITS.minPolar - 1e-6)
      expect(polarOf(c)).toBeLessThanOrEqual(LIMITS.maxPolar + 1e-6)
      expect(c.target).toEqual(clampTarget(c.target))
      expect(c.position[1]).toBeGreaterThan(c.target[1])
    }
  })
  it('is idempotent, and leaves a view that is inside the limits as it was', () => {
    for (const v of cases) {
      const once = clampView(v)
      const twice = clampView(once)
      twice.position.forEach((n, i) => expect(n).toBeCloseTo(once.position[i], 6))
      twice.target.forEach((n, i) => expect(n).toBeCloseTo(once.target[i], 6))
    }
    const inside = clampView(DEFAULT_VIEW)
    inside.position.forEach((n, i) => expect(n).toBeCloseTo(DEFAULT_VIEW.position[i], 6))
  })
  it('keeps the way the camera looks: only the amount is limited', () => {
    const far = clampView({ target: [0, 0, 0], position: [1000, 1000, 0] })
    expect(Math.atan2(far.position[0], far.position[2])).toBeCloseTo(Math.PI / 2, 6)
  })
  it('the distance may be capped lower than the default (the overview of a narrow window)', () => {
    expect(distanceOf(clampView({ target: [0, 0, 0], position: [0, 200, 100] }, 150))).toBeLessThanOrEqual(150 + 1e-6)
  })
})

describe('panStepInto', () => {
  it('up is away from the camera, however the map is turned', () => {
    // the camera south of the target looks north: up is -z
    const north = step({ up: true }, 0)
    expect(north.x).toBeCloseTo(0, 9)
    expect(north.z).toBeLessThan(0)
    // the camera east of the target looks west: up is -x
    const west = step({ up: true }, Math.PI / 2)
    expect(west.x).toBeLessThan(0)
    expect(west.z).toBeCloseTo(0, 9)
  })
  it('right is to the right of the screen', () => {
    const e = step({ right: true }, 0)
    expect(e.x).toBeGreaterThan(0)
    expect(e.z).toBeCloseTo(0, 9)
    const s = step({ right: true }, Math.PI / 2)
    expect(s.z).toBeLessThan(0)
  })
  it('opposite keys cancel, no key is no movement', () => {
    expect(step({ left: true, right: true, up: true, down: true })).toEqual({ x: 0, z: 0 })
    expect(step({})).toEqual({ x: 0, z: 0 })
  })
  it('a diagonal is no faster than a straight line', () => {
    const a = step({ up: true })
    const d = step({ up: true, right: true })
    expect(Math.hypot(d.x, d.z)).toBeCloseTo(Math.hypot(a.x, a.z), 9)
  })
  it('the speed follows the distance: close in it is slower', () => {
    const near = step({ up: true }, 0, 40)
    const far = step({ up: true }, 0, 200)
    expect(Math.abs(far.z)).toBeCloseTo(Math.abs(near.z) * 5, 9)
    expect(Math.abs(step({ up: true }, 0, 100, 0.1).z)).toBeCloseTo(100 * PAN_SPEED * 0.1, 9)
  })
  it('a very long frame counts as a tenth of a second, and a negative one as nothing', () => {
    expect(step({ up: true }, 0, 100, 5).z).toBeCloseTo(step({ up: true }, 0, 100, 0.1).z, 9)
    expect(Math.abs(step({ up: true }, 0, 100, -1).z)).toBe(0)
  })
  it('held for a minute at any turn, the target clamped each frame never leaves the box', () => {
    let t: [number, number, number] = [0, 0, 0]
    const out = { x: 0, z: 0 }
    for (let az = 0; az < Math.PI * 2; az += 0.7) {
      for (let i = 0; i < 3600; i++) {
        panStepInto(out, { ...none, right: true, up: true }, az, 150, 1 / 60)
        t = clampTarget([t[0] + out.x, t[1], t[2] + out.z])
      }
      expect(Math.abs(t[0])).toBeLessThanOrEqual(PAN_BOX.x1)
      expect(Math.abs(t[2])).toBeLessThanOrEqual(PAN_BOX.z1)
    }
  })
})
