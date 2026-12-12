/**
 * The one place where an instant and the "wall clock" of the festival meet.
 *
 * An instant is a point in time (a `Date`, a count of ms). A wall clock is what a person at the festival reads off a clock: Europe/Bucharest,
 * UTC+2 in winter and UTC+3 from the last Sunday of March, 01:00 UTC, to the last Sunday of October, 01:00 UTC (the EU rule, the same for
 * Romania since 1997). Event Control keeps its wall clock as a `Date` whose UTC fields ARE the wall clock fields (`programme.ts`), so these two
 * functions are how a real instant becomes such a date and back. Pure arithmetic: no clock is read, no `Intl`, no time zone database.
 */

const HOUR = 3_600_000
const EET = 2 * HOUR
const EEST = 3 * HOUR

/** The last Sunday of the month at 01:00 UTC, as ms. `month` is 0-based. */
function lastSundayUtc(year: number, month: number): number {
  const last = new Date(Date.UTC(year, month + 1, 0, 1))
  return last.getTime() - last.getUTCDay() * 24 * HOUR
}

/** Whether Bucharest is on summer time (UTC+3) at this instant. */
export function isSummerTime(instantMs: number): boolean {
  const year = new Date(instantMs).getUTCFullYear()
  return instantMs >= lastSundayUtc(year, 2) && instantMs < lastSundayUtc(year, 9)
}

/** The offset of Bucharest from UTC at this instant, in ms (2 h or 3 h). */
export const bucharestOffsetMs = (instantMs: number): number => (isSummerTime(instantMs) ? EEST : EET)

const msOf = (d: Date | number): number => (typeof d === 'number' ? d : d.getTime())

/** The wall clock in Bucharest at an instant, as a `Date` whose UTC fields are the wall clock fields: `2027-07-09T21:00:00+03:00` gives 21:00 on the 9th. */
export function wallClockOf(instant: Date | number): Date {
  const t = msOf(instant)
  return new Date(t + bucharestOffsetMs(t))
}

/**
 * The instant a wall clock reading in Bucharest means, the inverse of `wallClockOf`. Two readings need a rule, and the rule is fixed:
 * a reading that happens twice (the hour that is repeated when the clocks go back) means the first time, still on summer time;
 * a reading that never happens (the hour skipped when they go forward) means the instant the clocks would show it at the old offset,
 * that is one hour later on the wall.
 */
export function instantOf(wallClock: Date | number): Date {
  const w = msOf(wallClock)
  for (const offset of [EEST, EET]) if (wallClockOf(w - offset).getTime() === w) return new Date(w - offset)
  return new Date(w - EET)
}

/** The festival day an instant belongs to, as `YYYY-MM-DD`: the day turns at 06:00 on the wall clock in Bucharest. */
export const festivalDayOf = (instant: Date | number): string => new Date(wallClockOf(instant).getTime() - 6 * HOUR).toISOString().slice(0, 10)
