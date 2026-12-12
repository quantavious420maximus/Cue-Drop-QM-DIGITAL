import { describe, expect, it } from 'vitest'
import { clockSkew, standOffset, walkAt } from '../../src/components/harta3d/walk'

const walk = { from: { x: 0, z: 0 }, to: { x: 10, z: 0 }, left_ms: 1000, arrives_ms: 5000 }

describe('mersul oamenilor trimiși', () => {
  it('stau la început înainte de plecare și la sfârșit după sosire', () => {
    expect(walkAt(walk, 0)).toMatchObject({ x: 0, z: 0, walking: false })
    expect(walkAt(walk, 9000)).toMatchObject({ x: 10, z: 0, walking: false })
  })
  it('merg între ele, lent la capete, fără să iasă din drum și fără să se întoarcă', () => {
    let last = -1
    for (let t = 1000; t <= 5000; t += 250) {
      const p = walkAt(walk, t, 0)
      expect(p.x).toBeGreaterThanOrEqual(last)
      expect(p.x).toBeLessThanOrEqual(10)
      last = p.x
    }
    expect(walkAt(walk, 3000, 0).x).toBeCloseTo(5, 5)
    expect(walkAt(walk, 1250, 0).x).toBeLessThan(0.7)
    expect(walkAt(walk, 3000, 2).z).toBeCloseTo(2, 5)
    expect(walkAt(walk, 3000, 2).walking).toBe(true)
  })
  it('ceasul serverului față de al browserului', () => {
    expect(clockSkew('2026-11-26T12:00:05.000Z', Date.parse('2026-11-26T12:00:00.000Z'))).toBe(5000)
    expect(clockSkew('nu e dată', 1)).toBe(0)
  })
  it('locul de stat e stabil și aproape', () => {
    expect(standOffset(7)).toEqual(standOffset(7))
    expect(Math.hypot(standOffset(123).x, standOffset(123).z)).toBeLessThan(3)
  })
})
