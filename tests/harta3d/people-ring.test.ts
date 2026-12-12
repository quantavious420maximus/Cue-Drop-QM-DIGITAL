import { describe, expect, it } from 'vitest'
import { placeAround } from '../../src/components/harta3d/people-ring'

describe('placeAround', () => {
  it('gives the asked number of spots and none twice', () => {
    for (const count of [0, 1, 3, 8, 25, 60]) {
      const spots = placeAround(count, 4)
      expect(spots).toHaveLength(count)
      const keys = new Set(spots.map((s) => `${s.x.toFixed(3)},${s.z.toFixed(3)}`))
      expect(keys.size).toBe(count)
    }
  })
  it('keeps people apart', () => {
    const spots = placeAround(60, 4)
    let min = Infinity
    for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) min = Math.min(min, Math.hypot(spots[i].x - spots[j].x, spots[i].z - spots[j].z))
    expect(min).toBeGreaterThan(0.9)
  })
  it('is the same for the same input and starts at the radius', () => {
    expect(placeAround(12, 5)).toEqual(placeAround(12, 5))
    const first = placeAround(1, 5)[0]
    expect(Math.hypot(first.x, first.z)).toBeCloseTo(5)
  })
  it('puts the next people further out, never closer', () => {
    const spots = placeAround(40, 4)
    expect(Math.min(...spots.map((s) => Math.hypot(s.x, s.z)))).toBeGreaterThanOrEqual(4 - 1e-9)
  })
})
