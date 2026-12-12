const LOCAL = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::\d{2})?$/
const DAY = /^(\d{4})-(\d{2})-(\d{2})$/

const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const MONTHS = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie']

const pad = (n: number) => String(n).padStart(2, '0')

/** Minutes since the epoch for a local `YYYY-MM-DDTHH:MM`, read as UTC wall-clock. null when it is not a real time. */
export function parseLocal(value: string): number | null {
  const m = LOCAL.exec(value.trim())
  if (!m) return null
  const [y, mo, d, h, mi] = m.slice(1).map(Number)
  const ms = Date.UTC(y, mo - 1, d, h, mi)
  const back = new Date(ms)
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d || h > 23 || mi > 59) return null
  return ms / 60_000
}

export function formatLocal(minutes: number): string {
  const d = new Date(minutes * 60_000)
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`
}

/** The same local time moved by `delta` minutes; an unreadable value comes back unchanged. */
export function shiftLocal(value: string, delta: number): string {
  const at = parseLocal(value)
  return at === null ? value : formatLocal(at + delta)
}

export const dayOf = (local: string): string => local.slice(0, 10)

/** `2027-07-07` plus `n` days. */
export function addDays(day: string, n: number): string {
  const m = DAY.exec(day)
  if (!m) return day
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + n))
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

/** `2027-07-08T21:30` as `8 iulie, 21:30`. */
export function showSlotTime(local: string, lang: 'ro' | 'en' = 'ro'): string {
  const m = LOCAL.exec(local)
  if (!m) return local
  return `${Number(m[3])} ${(lang === 'en' ? MONTHS_EN : MONTHS)[Number(m[2]) - 1]}, ${m[4]}:${m[5]}`
}

/** `2027-07-08T21:30` as `8 iulie 2027`, or with the hour when it is not midnight. */
export function showDue(local: string, lang: 'ro' | 'en' = 'ro'): string {
  const m = LOCAL.exec(local)
  if (!m) return local
  const date = `${Number(m[3])} ${(lang === 'en' ? MONTHS_EN : MONTHS)[Number(m[2]) - 1]} ${m[1]}`
  return m[4] === '00' && m[5] === '00' ? date : `${date}, ${m[4]}:${m[5]}`
}
