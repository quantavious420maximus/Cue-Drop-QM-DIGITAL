import { describe, expect, it } from 'vitest'
import { cameraTargetFor, distanceOf, festivalView, polarOf, project, type Frame, type Vec3, type View } from '../../src/components/harta3d/camera'

function screen(points: Vec3[], view: View, frame: Frame) {
  const azimuth = Math.atan2(view.position[0] - view.target[0], view.position[2] - view.target[2])
  return project(points, view.target, azimuth, polarOf(view), distanceOf(view), frame)
}

describe('Event Control · framing in the actual map viewport', () => {
  it.each([[354, 378], [535, 415], [748, 481], [876, 612], [982, 640], [1312, 710], [1780, 666]])('fits both gates and the six stages at %i × %i', (width, height) => {
    const f = { aspect: width / height, height }
    const overview = festivalView(f)
    const points = screen([
      [-57.6, 9.6, -58.8], [55.2, 0, 51.6],
      [-31.2, 15, 34.8], [6, 15, 37.2], [45.6, 11, -38.4],
      [28.8, 11, 12], [10.8, 11, -20.4], [-24, 11, -12],
    ], overview, f)
    for (const {x, y} of points) {
      expect(Math.abs(x)).toBeLessThan(.99)
      expect(Math.abs(y)).toBeLessThan(.99)
    }
    expect((1 - points[0].y) * height / 2).toBeGreaterThan(91)
    expect((1 + points[1].y) * height / 2).toBeGreaterThan(54)
    expect(points[2].x).toBeLessThan(points[3].x)
    expect(points[3].x).toBeLessThan(points[4].x)
    expect(points[3].y).toBeLessThan(points[4].y)
  })
  it.each([Math.PI, -Math.PI/2, -Math.PI/4, 0])('looks toward the stage from the audience at yaw %f with the inspector open', yaw => {
    const frame = { aspect: 980/640, height: 640, coverLeft: .4 }
    const v = cameraTargetFor('scena', { x: 6, z: 37 }, true, yaw, frame)
    const dot = (v.position[0]-6)*Math.sin(yaw) + (v.position[2]-37)*Math.cos(yaw)
    expect(dot).toBeGreaterThan(0)
    const [center] = screen([[6, 4.5, 37]], v, frame)
    expect(center.x).toBeCloseTo(.4, 3)
    expect(center.y).toBeCloseTo(0, 3)
  })
})
