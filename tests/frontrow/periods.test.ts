import { describe, expect, it } from 'vitest'
import { bucharestDay, isWeekKey, previousWeekKey, weekKeyOf } from '../../src/domain/frontrow/periods'

describe('days and weeks in Bucharest time', () => {
  it('cuts the day at Bucharest midnight, not at UTC midnight', () => {
    expect(bucharestDay('2026-12-01T21:59:00Z')).toBe('2026-12-01') // 23:59 in winter
    expect(bucharestDay('2026-12-01T22:00:00Z')).toBe('2026-12-02') // 00:00 the next day
    expect(bucharestDay('2026-07-01T20:59:00Z')).toBe('2026-07-01') // 23:59 in summer (UTC+3)
    expect(bucharestDay('2026-07-01T21:00:00Z')).toBe('2026-07-02')
  })
  it('names ISO weeks that start on Monday', () => {
    expect(weekKeyOf('2026-12-01T10:00:00Z')).toBe('2026-W49')
    expect(weekKeyOf('2026-11-29T20:00:00Z')).toBe('2026-W48') // Sunday evening
    expect(weekKeyOf('2026-11-29T22:30:00Z')).toBe('2026-W49') // Monday 00:30 in Bucharest
    expect(weekKeyOf('2026-12-31T10:00:00Z')).toBe('2026-W53')
    expect(weekKeyOf('2027-01-03T10:00:00Z')).toBe('2026-W53')
    expect(weekKeyOf('2027-01-04T10:00:00Z')).toBe('2027-W01')
  })
  it('knows the week before', () => {
    expect(previousWeekKey(new Date('2026-12-01T10:00:00Z'))).toBe('2026-W48')
    expect(previousWeekKey(new Date('2027-01-05T10:00:00Z'))).toBe('2026-W53')
  })
  it('checks the shape of a week key', () => {
    expect(isWeekKey('2026-W49')).toBe(true)
    for (const bad of ['2026-W00', '2026-W54', '2026-49', '26-W49', '2026-W4', "2026-W49'; drop"]) expect(isWeekKey(bad)).toBe(false)
  })
})
