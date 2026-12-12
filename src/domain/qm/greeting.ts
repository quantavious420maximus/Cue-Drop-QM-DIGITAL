import type { Lang } from '../../lib/i18n/lang'

/** The part of the day of a simulated instant (its UTC hour, the wall clock the programme uses): morning from 5, afternoon from 12, evening from 18; the small hours are still „evening”. */
export type DayPart = 'morning' | 'afternoon' | 'evening'
export const dayPartOf = (clock: Date): DayPart => {
  const h = clock.getUTCHours()
  return h >= 5 && h < 12 ? 'morning' : h >= 12 && h < 18 ? 'afternoon' : 'evening'
}

/** What is not in order, the most important first: each is one short sentence. Empty when every status check is green. */
export type Degraded = 'store' | 'read_only' | 'model' | 'emitter' | 'clock'

const SAYS: Record<Lang, { part: Record<DayPart, string>; ok: string; degraded: Record<Degraded, string> }> = {
  en: {
    part: { morning: 'Good morning.', afternoon: 'Good afternoon.', evening: 'Good evening.' },
    ok: 'All systems are online.',
    degraded: {
      store: 'The data store is not answering reliably.',
      read_only: 'The stage is read-only, so nothing can be changed.',
      model: 'The model is unavailable, so I am answering from rules.',
      emitter: 'The event emitter is switched off.',
      clock: 'The simulation clock is paused.',
    },
  },
  ro: {
    part: { morning: 'Bună dimineața.', afternoon: 'Bună ziua.', evening: 'Bună seara.' },
    ok: 'Toate sistemele sunt online.',
    degraded: {
      store: 'Magazia de date nu răspunde sigur.',
      read_only: 'Orbit Nibiru este în modul doar-citire, deci nu se poate schimba nimic.',
      model: 'Modelul nu e disponibil, așa că răspund din reguli.',
      emitter: 'Emițătorul de evenimente e oprit.',
      clock: 'Ceasul simulării e oprit.',
    },
  },
}

/** The greeting QM says once when its window is first opened: the part of the day, then „all systems are online” only if every status check is green, else the one thing most in need of saying. */
export function greetingText(lang: Lang, part: DayPart, degraded: Degraded[]): string {
  const t = SAYS[lang]
  return `${t.part[part]} ${degraded.length === 0 ? t.ok : t.degraded[degraded[0]]}`
}

const ORDER: Degraded[] = ['store', 'read_only', 'model', 'emitter', 'clock']

/** The reasons of the status indicator (`briefLevel`) as what the greeting names, most important first. */
export function degradedFrom(reasons: string[]): Degraded[] {
  const has = (r: string): boolean => reasons.includes(r)
  const out: Degraded[] = []
  if (has('failing:store')) out.push('store')
  if (has('switch:read_only')) out.push('read_only')
  if (has('switch:ai_off') || has('failing:anthropic')) out.push('model')
  if (has('switch:emitter_off')) out.push('emitter')
  if (has('switch:clock_paused')) out.push('clock')
  return ORDER.filter((d) => out.includes(d))
}
