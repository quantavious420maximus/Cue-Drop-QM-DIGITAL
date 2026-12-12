import { append } from '../journal'
import { deciderAbove } from '../control/chain'
import { ALL_SCOPE } from '../control/scope'
import { sendMessageToPost } from '../mesaje/messages'
import { actAs } from '../mesaje/views'
import type { Store } from '../store'
import type { Result } from '../structura/types'
import { MIN, nextTerenId, patchTeren, plain, terenState } from './state'
import { NOTE_MAX, REPORT_KINDS, REPORT_LABEL, type FieldReport, type ReportKind } from './types'

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

/** Two reports of one type at one place this close are one: the second is „+1 confirmare”. */
export const MERGE_WINDOW_MIN = 5
/** The most reports one post may file in ten minutes. */
export const RATE_LIMIT = { per_ten_minutes: 5 }

export const isReportKindName = (v: unknown): v is ReportKind => typeof v === 'string' && (REPORT_KINDS as readonly string[]).includes(v)

/** The places a post may report about: its own and those of its department. */
export function reportablePlaces(store: Store, postId: string): string[] {
  const post = store.posts.get(postId)
  if (!post) return []
  const ids = new Set<string>([post.work_point_id])
  if (post.department_id) for (const p of store.posts.values()) if (p.department_id === post.department_id) ids.add(p.work_point_id)
  return [...ids].filter((id) => store.workPoints.has(id))
}

export interface ReportInput {
  kind: string
  place_id?: string | null
  severity?: number
  note?: string | null
}

export interface Filed {
  report: FieldReport
  merged: boolean
}

/**
 * A person on the ground reports something: it becomes an issue observed by their post, with the normal chain (`report-readings.ts`).
 * The same type at the same place within five minutes is „+1 confirmare”, not a new issue. „Am nevoie de ajutor” is always the highest
 * severity and tells the head of the department and the Event Control desk. The note is plain text, kept as data, and never goes to a log.
 */
export function fileReport(store: Store, postId: string, input: ReportInput, now: Date): Result<Filed> {
  const post = store.posts.get(postId)
  if (!post) return fail('NEAUTORIZAT', 'Nu ești legat de un post.')
  if (!isReportKindName(input.kind)) return fail('BAD_KIND', 'Alege unul dintre cele patru tipuri.')
  const place = input.place_id ? input.place_id : post.work_point_id
  if (!reportablePlaces(store, postId).includes(place)) return fail('NEAUTORIZAT', 'Poți raporta doar de la locurile departamentului tău.')
  const note = plain(input.note)
  if (note.length > NOTE_MAX) return fail('NOTE_TOO_LONG', `Nota are cel mult ${NOTE_MAX} de caractere.`)
  const severity = (input.kind === 'ajutor' ? 3 : [1, 2, 3].includes(Number(input.severity)) ? Number(input.severity) : 0) as 0 | 1 | 2 | 3
  if (severity === 0) return fail('BAD_SEVERITY', 'Alege gravitatea: mică, medie sau mare.')
  const state = terenState(store)
  const t = now.getTime()
  const recent = state.reports.filter((r) => (r.by_post_id === postId && t - Date.parse(r.at) < 10 * MIN) || (r.confirmed_by.includes(postId) && t - Date.parse(r.last_at) < 10 * MIN))
  if (recent.length >= RATE_LIMIT.per_ten_minutes) return fail('RATE_LIMITED', 'Ai trimis prea multe rapoarte într-un timp scurt. Așteaptă câteva minute.')

  const twin = state.reports.find((r) => r.kind === input.kind && r.work_point_id === place && t - Date.parse(r.last_at) < MERGE_WINDOW_MIN * MIN && t >= Date.parse(r.at))
  if (twin) {
    const again = twin.by_post_id === postId || twin.confirmed_by.includes(postId)
    const next: FieldReport = { ...twin, last_at: now.toISOString(), severity: Math.max(twin.severity, severity) as 1 | 2 | 3, ...(again ? {} : { confirmations: twin.confirmations + 1, confirmed_by: [...twin.confirmed_by, postId] }) }
    patchTeren(store, { reports: state.reports.map((r) => (r.id === twin.id ? next : r)) })
    append(store, { type: 'teren.report_confirmed', actor: postId, subject: `raport:${twin.id}`, data: { report_id: twin.id, kind: twin.kind, work_point_id: place, work_point_ids: [place] }, synthetic: true }, now)
    return { ok: true, value: { report: next, merged: true } }
  }

  const report: FieldReport = { id: nextTerenId(store, 'raport'), kind: input.kind, work_point_id: place, severity: severity as 1 | 2 | 3, note, by_post_id: postId, at: now.toISOString(), last_at: now.toISOString(), confirmations: 0, confirmed_by: [] }
  patchTeren(store, { reports: [...state.reports.filter((r) => t - Date.parse(r.last_at) < 3 * 60 * MIN), report].slice(-80) })
  // the journal says what kind and where, never the note
  append(store, { type: 'teren.report_filed', actor: postId, subject: `raport:${report.id}`, data: { report_id: report.id, kind: report.kind, label: REPORT_LABEL[report.kind], severity, work_point_id: place, work_point_ids: [place] }, synthetic: true }, now)
  if (report.kind === 'ajutor') notifyHelp(store, post.id, place, now)
  return { ok: true, value: { report, merged: false } }
}

/** „Am nevoie de ajutor”: the head of the department and the Event Control desk are told, in messages. */
function notifyHelp(store: Store, postId: string, place: string, now: Date): void {
  const post = store.posts.get(postId)
  if (!post) return
  const head = deciderAbove(store, post, false)
  const desk = actAs(store, ALL_SCOPE)
  const where = store.workPoints.get(place)?.display_name ?? place
  const text = `${post.title}, ${post.holder}, cere ajutor la ${where}. Mergi acolo sau trimite pe cineva.`
  for (const to of new Set([head?.id, desk].filter((x): x is string => !!x && x !== postId))) sendMessageToPost(store, ALL_SCOPE, { from_post_id: postId, post_id: to, text }, now)
}
