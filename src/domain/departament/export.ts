import { lei, toCsv, type Cell } from '../bani/csv'
import type { DataInfo } from '../control/types'
import { chipOf } from '../ingest/label'
import { LEVEL_LABEL } from '../structura/types'
import type { DepartmentHome, PersonState } from './home'
import type { RequestState } from './requests'

/** The tables of the home of a department that can be downloaded: the same ones the page draws, cut to what the session may see. */
export const DEPARTMENT_TABLES = ['oameni', 'cereri', 'probleme', 'sarcini', 'stoc', 'buget'] as const
export type DepartmentTable = (typeof DEPARTMENT_TABLES)[number]
export const isDepartmentTable = (v: unknown): v is DepartmentTable => typeof v === 'string' && (DEPARTMENT_TABLES as readonly string[]).includes(v)

const PERSON_WORD: Record<PersonState, string> = { activ: 'a intrat', invitat: 'invitat', pe_post: 'pe post, fără invitație', titular_test: 'titular de test (demo)', gol: 'gol' }
const REQUEST_WORD: Record<RequestState, string> = { trimisa: 'trimisă', acceptata: 'acceptată', facuta: 'făcută', refuzata: 'refuzată' }

/** What a row says about where its figure comes from: the simulation, or the live source with how fresh it is. The one view of Event Control decides it, the file only repeats it. */
export function sourceWord(data: DataInfo | null): string {
  if (!data || data.source === 'simulator') return 'simulare (date de test)'
  return chipOf(data).text.toLowerCase()
}

/**
 * One table of the home of a department as a file (`;` between fields, UTF-8 with a BOM), for exactly the rows the page shows. Null when the table does not
 * exist for this department or event: a prepared event has only its people (its requests, problems, tasks, stock and budget are the demo event's), the
 * budget exists only for a session that may see the department's accounts, and the stock only where the department has bars or stands. The rows that are
 * figures of Event Control carry the source of the view they came from.
 */
export function departmentCsv(v: DepartmentHome, table: DepartmentTable): { filename: string; body: string } | null {
  const name = `scena-departament-${v.department.code}-${table}.csv`
  const source = sourceWord(v.data)
  switch (table) {
    case 'oameni': {
      const rows = v.people.lines.map((l): Cell[] => [l.post_id, l.post_title, LEVEL_LABEL[l.level], l.holder, PERSON_WORD[l.state], l.on_shift === null ? null : l.on_shift ? 'da' : 'nu', l.work_point])
      return { filename: name, body: toCsv(['Cod post', 'Post', 'Nivel', 'Persoană', 'Stare', 'De tură acum', 'Loc de muncă'], rows) }
    }
    case 'cereri': {
      if (!v.requests) return null
      const rows = [...v.requests.received, ...v.requests.sent].map((r): Cell[] => [r.side === 'received' ? 'primită' : 'trimisă', r.subject, r.from.department || r.from.title, r.to, r.due, REQUEST_WORD[r.state], r.refuse_reason])
      return { filename: name, body: toCsv(['Sens', 'Subiect', 'De la', 'Către', 'Termen', 'Stare', 'Motiv refuz'], rows) }
    }
    case 'probleme': {
      if (!v.problems) return null
      return { filename: name, body: toCsv(['Gravitate', 'Problemă', 'Loc', 'De când', 'Sursa cifrelor'], v.problems.map((p): Cell[] => [p.severity, p.headline, p.place, p.since, source])) }
    }
    case 'sarcini': {
      if (!v.tasks) return null
      return { filename: name, body: toCsv(['Sarcină', 'Termen', 'Responsabil'], v.tasks.open.map((t): Cell[] => [t.title, t.due_at, t.owner])) }
    }
    case 'stoc': {
      if (!v.stock) return null
      // with no live data the page shows nothing for the stock, so the file has no rows either: nothing is invented
      const rows = v.data?.no_data ? [] : v.stock.low.map((x): Cell[] => [x.place, x.name, x.qty, x.unit, x.minutes_left, source])
      return { filename: name, body: toCsv(['Loc', 'Produs', 'Cantitate', 'Unitate', 'Minute rămase', 'Sursa cifrelor'], rows) }
    }
    case 'buget': {
      if (!v.budget) return null
      const b = v.budget
      return { filename: name, body: toCsv(['Departament', 'Alocat (lei)', 'Angajat (lei)', 'Plătit (lei)', 'Rămas (lei)', 'Depășit'], [[b.department, lei(b.allocated), lei(b.committed), lei(b.paid), lei(b.left), b.over ? 'da' : 'nu']]) }
    }
  }
}
