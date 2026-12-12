import { describe, expect, it } from 'vitest'
import { pickGroup, secondsLeft } from '../../src/components/harta3d/follow-store'

const w = (id: string, to: string, left: string, arrives: string, x = 0, z = 0) => ({ id, x, z, to, left, arrives })

describe('camera urmărește oamenii trimiși', () => {
  it('fără nimeni pe drum, nu urmărește nimic', () => {
    expect(pickGroup([])).toBeNull()
  })
  it('alege grupul trimis cel mai recent și îi ia mijlocul', () => {
    const g = pickGroup([
      w('a', 'poarta-1', '2026-12-05T18:00:00Z', '2026-12-05T18:01:00Z', 0, 0),
      w('b', 'poarta-1', '2026-12-05T18:00:01Z', '2026-12-05T18:01:00Z', 10, 0),
      w('c', 'poarta-1', '2026-12-05T18:00:02Z', '2026-12-05T18:01:05Z', 20, 30),
      w('d', 'bar-6', '2026-12-05T17:58:00Z', '2026-12-05T18:02:00Z', 500, 500),
    ])
    expect(g).toMatchObject({ to: 'poarta-1', count: 3, x: 10, z: 10 })
    expect(g?.arrivesAt).toBe(Date.parse('2026-12-05T18:01:05Z'))
    expect(g?.key).toBe('poarta-1|2026-12-05T18:00:00Z')
  })
  it('secundele rămase nu sunt niciodată negative', () => {
    expect(secondsLeft(Date.parse('2026-12-05T18:01:00Z'), Date.parse('2026-12-05T18:00:22Z'))).toBe(38)
    expect(secondsLeft(Date.parse('2026-12-05T18:01:00Z'), Date.parse('2026-12-05T18:02:00Z'))).toBe(0)
  })
})
