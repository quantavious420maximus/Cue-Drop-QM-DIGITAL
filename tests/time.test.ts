import { describe, expect, it } from 'vitest'
import { bucharestOffsetMs, festivalDayOf, instantOf, isSummerTime, wallClockOf } from '../src/domain/time'

const iso = (d: Date): string => d.toISOString().slice(0, 19)
const at = (s: string): number => Date.parse(s)

describe('wallClockOf: Bucharest on the wall', () => {
  it('a producer at 21:00+03:00 in July is 21:00 on the wall, 18:00 UTC', () => {
    const t = at('2027-07-09T21:00:00+03:00')
    expect(new Date(t).toISOString()).toBe('2027-07-09T18:00:00.000Z')
    expect(iso(wallClockOf(t))).toBe('2027-07-09T21:00:00')
  })
  it('23:30+03:00 stays on its own day: the wall clock does not slip into the next', () => {
    expect(iso(wallClockOf(at('2027-07-09T23:30:00+03:00')))).toBe('2027-07-09T23:30:00')
    expect(iso(wallClockOf(at('2027-07-09T00:30:00+03:00')))).toBe('2027-07-09T00:30:00')
    // 23:30 local is 20:30 UTC: the festival day is still the 9th, and 06:00 local is where it turns
    expect(festivalDayOf(at('2027-07-09T23:30:00+03:00'))).toBe('2027-07-09')
    expect(festivalDayOf(at('2027-07-10T05:59:00+03:00'))).toBe('2027-07-09')
    expect(festivalDayOf(at('2027-07-10T06:00:00+03:00'))).toBe('2027-07-10')
  })
  it('the day turns at 06:00 in Bucharest, not at 06:00 UTC', () => {
    // 04:00 UTC on 10 July is 07:00 local: already the 10th, while a cut at 06:00 UTC would still say the 9th
    expect(festivalDayOf(at('2027-07-10T04:00:00Z'))).toBe('2027-07-10')
    expect(new Date(at('2027-07-10T04:00:00Z') - 6 * 3_600_000).toISOString().slice(0, 10)).toBe('2027-07-09')
  })
  it('the night the clocks go forward (2027-03-28, 03:00 becomes 04:00 at 01:00 UTC)', () => {
    expect(iso(wallClockOf(at('2027-03-28T00:59:59Z')))).toBe('2027-03-28T02:59:59')
    expect(iso(wallClockOf(at('2027-03-28T01:00:00Z')))).toBe('2027-03-28T04:00:00')
    expect(isSummerTime(at('2027-03-28T00:59:59Z'))).toBe(false)
    expect(isSummerTime(at('2027-03-28T01:00:00Z'))).toBe(true)
    // the hour that does not exist: the reading 03:30 means the instant 04:30 shows, one hour on
    expect(iso(wallClockOf(instantOf(Date.UTC(2027, 2, 28, 3, 30))))).toBe('2027-03-28T04:30:00')
    expect(instantOf(Date.UTC(2027, 2, 28, 3, 30)).toISOString()).toBe('2027-03-28T01:30:00.000Z')
  })
  it('the night the clocks go back (2026-10-25, 04:00 becomes 03:00 at 01:00 UTC)', () => {
    expect(iso(wallClockOf(at('2026-10-25T00:59:59Z')))).toBe('2026-10-25T03:59:59')
    expect(iso(wallClockOf(at('2026-10-25T01:00:00Z')))).toBe('2026-10-25T03:00:00')
    // the hour that happens twice: the reading 03:30 means the first time (summer time, 00:30 UTC)
    expect(instantOf(Date.UTC(2026, 9, 25, 3, 30)).toISOString()).toBe('2026-10-25T00:30:00.000Z')
    // and the second one is reachable from its own instant
    expect(iso(wallClockOf(at('2026-10-25T01:30:00Z')))).toBe('2026-10-25T03:30:00')
  })
  it('the festival day across the change of hour is still one day per 24 wall hours', () => {
    expect(festivalDayOf(at('2026-10-25T02:00:00Z'))).toBe('2026-10-24') // 04:00 local, before 06:00
    expect(festivalDayOf(at('2026-10-25T04:00:00Z'))).toBe('2026-10-25') // 06:00 local
    expect(festivalDayOf(at('2027-03-28T02:59:00Z'))).toBe('2027-03-27') // 05:59 local (summer time)
    expect(festivalDayOf(at('2027-03-28T03:00:00Z'))).toBe('2027-03-28') // 06:00 local
  })
  it('instantOf inverts wallClockOf for every quarter hour of two years, outside the repeated hour', () => {
    let checked = 0
    for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2028, 0, 1); t += 15 * 60_000) {
      const w = wallClockOf(t)
      const back = instantOf(w).getTime()
      // an instant in the second pass of the repeated hour maps back to the first one: same wall reading, one hour earlier
      if (back !== t) expect(back).toBe(t - 3_600_000)
      else checked++
      expect(wallClockOf(back).getTime()).toBe(w.getTime())
    }
    expect(checked).toBeGreaterThan(60_000)
  })
  it('offsets are 2 h in winter and 3 h in summer, and a Date or a number both work', () => {
    expect(bucharestOffsetMs(at('2026-12-12T12:00:00Z'))).toBe(2 * 3_600_000)
    expect(bucharestOffsetMs(at('2026-07-09T12:00:00Z'))).toBe(3 * 3_600_000)
    expect(wallClockOf(new Date(at('2026-12-12T12:00:00Z'))).getTime()).toBe(wallClockOf(at('2026-12-12T12:00:00Z')).getTime())
  })
})
