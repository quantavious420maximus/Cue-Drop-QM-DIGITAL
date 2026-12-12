/** The parts of the programme the browser needs, without the 134-set data or the store. */
export { DAY_FROM, DAY_LABELS, DAY_TO, DEMO_GATES, FESTIVAL_DAYS, PROGRAMME_SOURCE_LINE, UNPUBLISHED } from './programme-constants'
export { clockText as hourText } from './curves'

import type { ActLite } from './programme-view'
import { UNPUBLISHED } from './programme-constants'

/** `în 12 min` or `în 1 h 05 min`. */
export function inText(minutes: number): string {
  const m = Math.max(0, Math.ceil(minutes))
  return m < 60 ? `în ${m} min` : `în ${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`
}

/** The line a stage label on the map shows: the act playing now, or when the next one starts, or why there is none. */
export function stageLine(s: { published: boolean; now: ActLite | null; next: ActLite | null; sets_today: number }): string {
  if (!s.published) return UNPUBLISHED
  if (s.now) return `acum: ${s.now.artist}`
  if (s.next) return `urmează ${s.next.start} · ${s.next.artist}`
  return s.sets_today === 0 ? 'fără program azi' : 'program încheiat azi'
}
