import { describe, expect, it } from 'vitest'
import { cameraFitZone, cameraTargetFor, DEFAULT_VIEW, distanceOf, evacuationView, introFor, INTRO_VIEW, LIMITS, OVERVIEW_BIAS, OVERVIEW_FILL, overviewFor, polarOf, project, withinLimits, type Vec3 } from '../../src/components/harta3d/camera'
import { toWorld, toWorldFree } from '../../src/components/harta3d/coords'
import { WORK_POINT_KINDS } from '../../src/domain/structura/types'
import { LAYOUT } from '../../src/domain/structura/layout'

describe('camera views', () => {
  it('the overview is inside the limits and the intro starts further and higher', () => {
    expect(withinLimits(DEFAULT_VIEW)).toBe(true)
    expect(distanceOf(INTRO_VIEW)).toBeGreaterThan(distanceOf(DEFAULT_VIEW))
    expect(INTRO_VIEW.position[1]).toBeGreaterThan(DEFAULT_VIEW.position[1])
  })
  it('the camera is above the ground at every view and never upside down', () => {
    for (const v of [DEFAULT_VIEW, cameraTargetFor('scena', { x: 0, z: -48 }, true)]) {
      expect(v.position[1]).toBeGreaterThan(v.target[1])
      expect(polarOf(v)).toBeLessThanOrEqual(LIMITS.maxPolar)
      expect(polarOf(v)).toBeGreaterThanOrEqual(LIMITS.minPolar)
    }
  })
  it('the close view of each kind of work point is inside the limits, at every place of the layout', () => {
    for (const kind of WORK_POINT_KINDS) {
      for (const entry of LAYOUT.values()) {
        if (entry.kind !== kind) continue
        const world = toWorld(entry.x, entry.z)
        expect(withinLimits(cameraTargetFor(kind, world))).toBe(true)
        expect(withinLimits(cameraTargetFor(kind, world, true))).toBe(true)
      }
    }
  })
  it('looks at the place it flies to', () => {
    const v = cameraTargetFor('bar', { x: 12, z: -7 })
    expect(v.target[0]).toBe(12)
    expect(v.target[2]).toBe(-7)
  })
  it('a kind it does not know still gets a view inside the limits, and a place at the very edge stays reachable', () => {
    expect(withinLimits(cameraTargetFor('ceva-nou', { x: 60, z: 60 }))).toBe(true)
    expect(withinLimits(cameraTargetFor('poarta', { x: 500, z: -500 }))).toBe(true)
  })
  it('a main stage is seen from further than a small one', () => {
    const at = { x: 0, z: -48 }
    expect(distanceOf(cameraTargetFor('scena', at, true))).toBeGreaterThan(distanceOf(cameraTargetFor('scena', at, false)))
  })

  const corners: Vec3[] = [[-60, 0, -60], [60, 0, -60], [60, 0, 60], [-60, 0, 60]]
  const azimuthOf = (v: { position: Vec3; target: Vec3 }) => Math.atan2(v.position[0] - v.target[0], v.position[2] - v.target[2])
  const screenOf = (v: { position: Vec3; target: Vec3 }, points: Vec3[], frame: { aspect: number; coverLeft?: number }) => project(points, v.target, azimuthOf(v), polarOf(v), distanceOf(v), frame)

  it('the overview fits the perimeter to about 82% of the canvas width at every canvas shape, and recomputes on resize', () => {
    for (const aspect of [0.9, 1.31, 1.6, 2.2]) {
      const v = overviewFor({ aspect })
      const xs = screenOf(v, corners, { aspect }).map((p) => p.x)
      const share = (Math.max(...xs) - Math.min(...xs)) / 2
      expect(share, `aspect ${aspect}`).toBeGreaterThan(OVERVIEW_FILL - 0.02)
      expect(share, `aspect ${aspect}`).toBeLessThan(OVERVIEW_FILL + 0.02)
      // a little left of the middle, so the sea on the right has more room than the car parks on the left
      expect(Math.abs((Math.max(...xs) + Math.min(...xs)) / 2 - OVERVIEW_BIAS)).toBeLessThan(0.03)
      expect(distanceOf(v)).toBeLessThanOrEqual(LIMITS.maxDistance)
    }
    expect(distanceOf(overviewFor({ aspect: 0.9 }))).toBeGreaterThan(distanceOf(overviewFor({ aspect: 2.2 })))
    expect(distanceOf(introFor(overviewFor({ aspect: 1.31 })))).toBeGreaterThan(distanceOf(overviewFor({ aspect: 1.31 })))
  })

  it('the camera of a selected place stands where it and its neighbourhood fill 35 to 45% of the free canvas, and the place sits in the free part', () => {
    const frame = { aspect: 848 / 648, coverLeft: 396 / 848 }
    const spot = { x: -40, z: -30 }
    for (const [kind, radius] of [['poarta', 9], ['bar', 7], ['scena', 13], ['sector', 18]] as const) {
      const v = cameraTargetFor(kind, spot, false, undefined, frame)
      expect(withinLimits(v), kind).toBe(true)
      const free = 1 - frame.coverLeft
      const probe: Vec3[] = [[spot.x - radius, 0, spot.z], [spot.x + radius, 0, spot.z]]
      const [a, b] = screenOf(v, probe, frame)
      const share = Math.abs(b.x - a.x) / 2 / free
      expect(share, kind).toBeGreaterThan(0.2)
      expect(share, kind).toBeLessThan(0.5)
      // the place itself lands right of the panel: its x on screen (-1..1) is past the panel's edge
      const [at] = screenOf(v, [[spot.x, 1.5, spot.z]], frame)
      expect(at.x, kind).toBeGreaterThan(-1 + 2 * frame.coverLeft)
    }
  })

  it('the camera never goes closer than the minimum and never further than the overview when a place is picked', () => {
    const frame = { aspect: 1.31 }
    for (const kind of ['poarta', 'bar', 'scena', 'zona', 'central']) {
      const d = distanceOf(cameraTargetFor(kind, { x: 0, z: 0 }, true, undefined, frame))
      expect(d).toBeGreaterThanOrEqual(LIMITS.minDistance)
      expect(d).toBeLessThan(distanceOf(overviewFor(frame)))
    }
  })
})

describe('cadrarea unei zone', () => {
  const frame = { aspect: 1.6, fov: 38, coverLeft: 0.25 }
  // the sector in front of the main stage, in world units
  const sector = [toWorldFree(4, 55), toWorldFree(40, 55), toWorldFree(40, 92), toWorldFree(4, 92)]
  const corners = (poly: { x: number; z: number }[]): Vec3[] => poly.map((p) => [p.x, 0, p.z])
  const spreadOf = (v: ReturnType<typeof cameraFitZone>, poly: { x: number; z: number }[], f: typeof frame) => {
    const azimuth = Math.atan2(v.position[0] - v.target[0], v.position[2] - v.target[2])
    const pts = project(corners(poly), v.target, azimuth, polarOf(v), distanceOf(v), f)
    const xs = pts.map((p) => p.x)
    const ys = pts.map((p) => p.y)
    return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }
  }

  it('zona umple cam 85% din partea liberă a pânzei și e centrată în ea, nu în spatele panoului', () => {
    const v = cameraFitZone(sector, frame)
    const s = spreadOf(v, sector, frame)
    const freeHalf = 1 - frame.coverLeft
    const centreX = frame.coverLeft
    // the wider of the two extents (across or up) reaches 85% of the free half-size, the other is not larger
    const wide = Math.max((s.x1 - s.x0) / 2 / freeHalf, (s.y1 - s.y0) / 2)
    expect(wide).toBeGreaterThan(0.8)
    expect(wide).toBeLessThan(0.9)
    expect((s.x0 + s.x1) / 2).toBeCloseTo(centreX, 1)
    expect((s.y0 + s.y1) / 2).toBeCloseTo(0, 1)
    expect(withinLimits(v)).toBe(true)
  })

  it('cu un panou și pe dreapta (QM), zona încape în partea liberă dintre ele', () => {
    const f = { aspect: 1.6, fov: 38, coverLeft: 0.25, coverRight: 0.2 }
    const v = cameraFitZone(sector, f)
    const s = spreadOf(v, sector, f)
    const lo = -1 + 2 * f.coverLeft
    const hi = 1 - 2 * f.coverRight
    expect(s.x0).toBeGreaterThanOrEqual(lo - 1e-6)
    expect(s.x1).toBeLessThanOrEqual(hi + 1e-6)
    expect((s.x0 + s.x1) / 2).toBeCloseTo((lo + hi) / 2, 1)
    expect(withinLimits(v)).toBe(true)
    // the place camera too: the place lands inside the free band
    const spot = { x: -40, z: -30 }
    const pv = cameraTargetFor('scena', spot, false, undefined, f)
    const [at] = project([[spot.x, 1.5, spot.z]], pv.target, Math.atan2(pv.position[0] - pv.target[0], pv.position[2] - pv.target[2]), polarOf(pv), distanceOf(pv), f)
    expect(at.x).toBeGreaterThan(lo)
    expect(at.x).toBeLessThan(hi)
  })

  it('fără panou zona e centrată pe pânză; o zonă mică nu coboară sub distanța cea mai mică', () => {
    const f = { aspect: 1.6, fov: 38, coverLeft: 0 }
    const v = cameraFitZone(sector, f)
    const s = spreadOf(v, sector, f)
    expect((s.x0 + s.x1) / 2).toBeCloseTo(0, 1)
    const heliport = [toWorldFree(-40, -6), toWorldFree(-36, -6), toWorldFree(-36, -2), toWorldFree(-40, -2)]
    const small = cameraFitZone(heliport, f)
    expect(distanceOf(small)).toBeGreaterThanOrEqual(LIMITS.minDistance - 1e-6)
    expect(withinLimits(small)).toBe(true)
  })

  it('o zonă din afara terenului (parcarea, campingul) se poate cadra tot în limite', () => {
    for (const poly of [[toWorldFree(-70, -26), toWorldFree(-12, -26), toWorldFree(-12, -13), toWorldFree(-70, -13)], [toWorldFree(7, -26), toWorldFree(50, -26), toWorldFree(50, -5), toWorldFree(7, -5)]]) {
      expect(withinLimits(cameraFitZone(poly, frame))).toBe(true)
    }
  })
})

describe('evacuation overhead camera', () => {
  it.each([0.55, 1, 1.8, 3.5])('keeps the entire site visible at aspect %s', aspect => {
    for (const [coverLeft, coverRight] of [[0, 0], [0.24, 0], [0, 0.24]]) {
      const frame = { aspect, coverLeft, coverRight }
      const v = evacuationView(frame)
      expect(polarOf(v)).toBeLessThan(0.002)
      const corners = [-66, 66].flatMap(x => [-66, 66].map(z => [x, 0, z] as Vec3))
      for (const point of project(corners, v.target, 0, polarOf(v), distanceOf(v), frame)) {
        expect(point.x).toBeGreaterThan(-1 + 2 * coverLeft)
        expect(point.x).toBeLessThan(1 - 2 * coverRight)
        expect(Math.abs(point.y)).toBeLessThan(1)
      }
    }
  })
})
