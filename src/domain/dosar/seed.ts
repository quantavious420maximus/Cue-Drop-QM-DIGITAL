/**
 * The seed of the demo records: a number from 0 up to (not including) 1 that depends only on the text it is given. The same text gives the same
 * number on every run and after every reset, so a person's birth date or a contract's signing day never moves. Nothing here is stored.
 */
export function unitOf(key: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  // a final mix so that keys that differ in one letter do not give neighbouring numbers
  h ^= h >>> 15
  h = Math.imul(h, 0x2c1b3c6d) >>> 0
  h ^= h >>> 12
  h = Math.imul(h, 0x297a2d39) >>> 0
  h ^= h >>> 15
  return (h >>> 0) / 0x1_0000_0000
}

/** A whole number from `lo` to `hi`, both included. */
export const intOf = (key: string, lo: number, hi: number): number => lo + Math.floor(unitOf(key) * (hi - lo + 1))

const DAY = 86_400_000
const pad = (n: number, w: number): string => String(n).padStart(w, '0')

/** `YYYY-MM-DD` shifted by a number of days. */
export const shiftDay = (day: string, n: number): string => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10)

/** A calendar day from a year, a month and a day of month (the day is kept to 28, so every month has it). */
export const dayOfYmd = (y: number, m: number, d: number): string => `${y}-${pad(m, 2)}-${pad(Math.min(d, 28), 2)}`

/** A day between two days, both included. */
export function dayBetween(key: string, from: string, to: string): string {
  const span = Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY)
  return shiftDay(from, intOf(key, 0, Math.max(0, span)))
}
