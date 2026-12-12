import { weekRange } from '../../domain/frontrow/periods'
import type { Lang } from './lang'

const MONTHS: Record<Lang, readonly string[]> = {
  ro: ['ian.', 'feb.', 'mar.', 'apr.', 'mai', 'iun.', 'iul.', 'aug.', 'sept.', 'oct.', 'nov.', 'dec.'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
}

/**
 * An ISO week key (`2026-W49`) as the days a person reads: `30 nov. - 6 dec. 2026` in Romanian, `30 Nov - 6 Dec 2026` in English.
 * The month is named once when the week stays inside it (`1 - 7 dec. 2026`) and the year is repeated when the week crosses New Year.
 * A plain hyphen, never a dash. A key that is not a week is returned as it came.
 */
export function formatWeek(lang: Lang, key: string): string {
  const range = weekRange(key)
  if (!range) return key
  const [fy, fm, fd] = range.from.split('-').map(Number)
  const [ty, tm, td] = range.to.split('-').map(Number)
  const m = MONTHS[lang]
  if (fy !== ty) return `${fd} ${m[fm - 1]} ${fy} - ${td} ${m[tm - 1]} ${ty}`
  if (fm !== tm) return `${fd} ${m[fm - 1]} - ${td} ${m[tm - 1]} ${ty}`
  return `${fd} - ${td} ${m[tm - 1]} ${ty}`
}
