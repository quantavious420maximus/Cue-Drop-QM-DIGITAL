import { describe, expect, it } from 'vitest'
import { GROUND_HALF, seeded, toWorld, WORLD_SIZE, yawToCentre } from '../../src/components/harta3d/coords'

describe('toWorld', () => {
  it('puts the corners of the layout at the corners of the ground and the middle at the origin', () => {
    expect(toWorld(0, 0)).toEqual({ x: -GROUND_HALF, z: -GROUND_HALF })
    expect(toWorld(100, 0)).toEqual({ x: GROUND_HALF, z: -GROUND_HALF })
    expect(toWorld(0, 100)).toEqual({ x: -GROUND_HALF, z: GROUND_HALF })
    expect(toWorld(100, 100)).toEqual({ x: GROUND_HALF, z: GROUND_HALF })
    expect(toWorld(50, 50)).toEqual({ x: 0, z: 0 })
    expect(WORLD_SIZE).toBe(GROUND_HALF * 2)
  })
  it('keeps the direction: more x goes right, more z goes towards the viewer', () => {
    expect(toWorld(60, 50).x).toBeGreaterThan(toWorld(40, 50).x)
    expect(toWorld(50, 60).z).toBeGreaterThan(toWorld(50, 40).z)
  })
  it('clamps values outside the square and values that are not numbers', () => {
    expect(toWorld(-20, 140)).toEqual(toWorld(0, 100))
    expect(toWorld(Number.NaN, Number.POSITIVE_INFINITY)).toEqual({ x: 0, z: 0 })
  })
  it('moves a work point without code: a new x gives a new place', () => {
    expect(toWorld(20, 24)).not.toEqual(toWorld(22, 24))
  })
})

describe('helpers', () => {
  it('turns the front of a thing towards the middle', () => {
    expect(yawToCentre({ x: 0, z: -40 })).toBeCloseTo(0)
    expect(Math.abs(yawToCentre({ x: 0, z: 40 }))).toBeCloseTo(Math.PI)
    expect(yawToCentre({ x: -30, z: -20 })).toBeCloseTo(Math.atan2(30, 20))
    expect(yawToCentre({ x: 0, z: 0 })).toBe(0)
  })
  it('gives the same random sequence for the same seed', () => {
    const a = seeded(7)
    const b = seeded(7)
    expect([a(), a(), a()]).toEqual([b(), b(), b()])
    expect(seeded(8)()).not.toBe(seeded(7)())
  })
})
