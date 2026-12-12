/**
 * Days and weeks of Frontrow are the ones of Bucharest, where the audience is: a day runs from midnight to midnight there, a week from Monday
 * to Sunday (ISO weeks, named `2026-W49`). The daily cap of engagement and the weekly board both count in these.
 */
const DAY_FMT = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Bucharest', year: 'numeric', month: '2-digit', day: '2-digit' })

/** The calendar day `YYYY-MM-DD` of an instant in Bucharest. */
export function bucharestDay(at: Date | string): string {
  const d = typeof at === 'string' ? new Date(at) : at
  const p = Object.fromEntries(DAY_FMT.formatToParts(d).map((x) => [x.type, x.value]))
  return `${p.year}-${p.month}-${p.day}`
}

/** The ISO week of an instant, as `YYYY-Www`, by its Bucharest day. */
export function weekKeyOf(at: Date | string): string {
  const [y, m, d] = bucharestDay(at).split('-').map(Number)
  const day = new Date(Date.UTC(y, m - 1, d))
  const weekday = day.getUTCDay() || 7
  // the Thursday of this week decides the year and the number
  day.setUTCDate(day.getUTCDate() + 4 - weekday)
  const yearStart = Date.UTC(day.getUTCFullYear(), 0, 1)
  const week = Math.ceil(((day.getTime() - yearStart) / 86_400_000 + 1) / 7)
  return `${day.getUTCFullYear()}-W${String(week).padStart(2, '0')}`
}

export const isWeekKey = (s: string): boolean => /^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$/.test(s)

/** The week before the one of `at`. */
export const previousWeekKey = (at: Date): string => weekKeyOf(new Date(at.getTime() - 7 * 86_400_000))

/** The Monday and the Sunday (`YYYY-MM-DD`) of an ISO week key, or null when the key is not one. */
export function weekRange(key: string): { from: string; to: string } | null {
  if (!isWeekKey(key)) return null
  const [y, w] = key.split('-W').map(Number)
  // 4 January is always in week 1: go to its Monday, then forward whole weeks
  const jan4 = new Date(Date.UTC(y, 0, 4))
  const monday = new Date(jan4.getTime() - ((jan4.getUTCDay() || 7) - 1) * 86_400_000 + (w - 1) * 7 * 86_400_000)
  const sunday = new Date(monday.getTime() + 6 * 86_400_000)
  return { from: monday.toISOString().slice(0, 10), to: sunday.toISOString().slice(0, 10) }
}
