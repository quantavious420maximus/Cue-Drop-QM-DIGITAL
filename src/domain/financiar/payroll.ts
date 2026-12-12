import { FESTIVAL_DAYS } from '../control/programme-constants'
import { isActive } from '../structura/duty'
import type { Store } from '../store'
import type { Level, Post, Shift } from '../structura/types'
import { LEVEL_LABEL } from '../structura/types'
import { formatLei } from './money'
import type { Bani } from './types'

/** What the payroll page says about itself, near its title and in the export. */
export const PAYROLL_STATE = 'ciornă de demo, nu este stat de plată'

/** Demo hourly rates by role, in bani. Invented for the demonstration: not a pay scale, not legal or accounting advice. */
export const DEMO_RATES: Record<Level, Bani> = {
  directie_generala: 12_000,
  director_directie: 9_500,
  sef_departament: 7_000,
  sef_echipa: 4_500,
  executie: 3_000,
}

/** The night shift pays this much more per hour (a demo rule, in per cent). */
export const NIGHT_SUPPLEMENT_PERCENT = 25

/** Hours of one day on each shift, from the shifts the posts already have. */
export const SHIFT_HOURS: Record<Shift, number> = { A: 8, B: 8, C: 8, birou: 9 }

export interface PayrollRow {
  post_id: string
  title: string
  holder: string
  level: Level
  department_id: string | null
  department: string
  /** Who employs the post: the organiser, or an invented firm. */
  employer: string
  shift: Shift
  days: number
  hours: number
  rate: Bani
  /** Integer bani. */
  total: Bani
}

const hourlyRate = (post: Post): Bani => Math.round((DEMO_RATES[post.level] * (post.shift === 'C' ? 100 + NIGHT_SUPPLEMENT_PERCENT : 100)) / 100)

/**
 * The draft of the pay for the festival days, from the shifts the posts already have: hours per person (a shift's hours on each of the five days),
 * the demo rate of the role (the night shift a quarter more), the total in bani. Only posts of a department that is switched on. Pure: the same
 * structure always gives the same draft. It is never approved here.
 */
export function payrollDraft(store: Store): PayrollRow[] {
  const days = FESTIVAL_DAYS.length
  const rows: PayrollRow[] = []
  for (const post of store.posts.values()) {
    if (!isActive(store, post)) continue
    const hours = SHIFT_HOURS[post.shift] * days
    const rate = hourlyRate(post)
    rows.push({
      post_id: post.id,
      title: post.title,
      holder: post.holder,
      level: post.level,
      department_id: post.department_id,
      department: post.department_id ? (store.departments.get(post.department_id)?.name ?? post.department_id) : (store.directions.get(post.direction_id)?.name ?? '-'),
      employer: post.employer,
      shift: post.shift,
      days,
      hours,
      rate,
      total: hours * rate,
    })
  }
  return rows.sort((a, b) => a.post_id.localeCompare(b.post_id, 'en', { numeric: true }))
}

export interface PayrollTotal {
  key: string
  name: string
  people: number
  hours: number
  total: Bani
}

const sum = (rows: PayrollRow[], key: (r: PayrollRow) => string, name: (r: PayrollRow) => string): PayrollTotal[] => {
  const by = new Map<string, PayrollTotal>()
  for (const r of rows) {
    const k = key(r)
    const t = by.get(k) ?? { key: k, name: name(r), people: 0, hours: 0, total: 0 }
    by.set(k, { ...t, people: t.people + 1, hours: t.hours + r.hours, total: t.total + r.total })
  }
  return [...by.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'ro'))
}

/** The totals by department (the posts that belong to none are counted under their direction) and by employing firm. */
export const totalsByDepartment = (rows: PayrollRow[]): PayrollTotal[] => sum(rows, (r) => r.department_id ?? `dir:${r.department}`, (r) => r.department)
export const totalsByFirm = (rows: PayrollRow[]): PayrollTotal[] => sum(rows, (r) => r.employer, (r) => r.employer)

const cell = (v: string | number): string => {
  const t = String(v)
  return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t
}

/**
 * The draft as CSV, one row per post, semicolon-separated (the Romanian spreadsheet convention), amounts in lei with a comma. The first lines
 * say what it is: a demo draft, not approved, not a pay slip.
 */
export function payrollCsv(rows: PayrollRow[]): string {
  const head = ['Post', 'Titlu', 'Titular (inventat)', 'Nivel', 'Departament', 'Angajator', 'Tură', 'Zile', 'Ore', 'Tarif pe oră (demo, lei)', 'Total (demo, lei)']
  const lines = [
    `# ${PAYROLL_STATE}`,
    '# Stare: ciornă, neaprobată. Tarifele și sumele sunt valori de demo.',
    head.join(';'),
    ...rows.map((r) => [r.post_id, r.title, r.holder, LEVEL_LABEL[r.level], r.department, r.employer, r.shift, r.days, r.hours, formatLei(r.rate, false), formatLei(r.total, false)].map(cell).join(';')),
  ]
  return `${lines.join('\r\n')}\r\n`
}
