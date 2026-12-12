import { operationalJournal } from '../journal'
import { toCsv, type Cell } from '../bani/csv'
import { chainFor } from '../control/chain'
import { travelMs } from '../control/deployments'
import { issueSpans, startOfHandled, type IssueSpan } from '../control/day'
import { controlState } from '../control/state'
import { issuesAt } from '../control/issues'
import { isAll, issueAllowed, type Scope } from '../control/scope'
import type { IssueKind } from '../control/types'
import type { Store } from '../store'
import { requestState } from '../teren/dispatch'
import { terenState } from '../teren/state'
import { REFUSAL_REASONS, isRefusalReason } from '../teren/types'
import type { Result } from '../structura/types'
import { sigurantaState } from './state'

const MIN = 60_000
const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

export type EntryKind = 'vazut' | 'decis' | 'trimis' | 'confirmat' | 'refuzat' | 'ajuns' | 'anunt' | 'inchis' | 'info'

export const ENTRY_LABEL: Record<EntryKind, string> = {
  vazut: 'Observat',
  decis: 'Decizie',
  trimis: 'Trimis',
  confirmat: 'Confirmat',
  refuzat: 'Refuzat sau fără răspuns',
  ajuns: 'Ajuns la loc',
  anunt: 'Anunț',
  inchis: 'Încheiat',
  info: 'Informare',
}

export interface LogEntry {
  at: string
  kind: EntryKind
  kind_label: string
  who: string
  text: string
  /** The answer of a person sent is real or simulated (a post without an open phone page answers by the clock); other entries are written by people at the console. */
  mode: 'real' | 'simulat' | null
}

export interface IncidentLog {
  key: string
  title: string
  place: string
  kind: string
  severity: 1 | 2 | 3
  opened_at: string
  closed_at: string | null
  /** Minutes from the first sight to the close (or to now while it is open). */
  minutes: number
  exercise: boolean
  entries: LogEntry[]
  note: string
}

export interface IncidentRow {
  key: string
  title: string
  place: string
  severity: 1 | 2 | 3
  opened_at: string
  closed_at: string | null
  acted: boolean
  exercise: boolean
}

const NOTE = 'Jurnalul se alcătuiește din registrul de decizii, din jurnalul de evenimente și din cererile trimise oamenilor. Un răspuns marcat „simulat” a venit de la ceas, nu de la un om.'

const person = (store: Store, id: string | null | undefined): string => {
  const p = id ? store.posts.get(id) : undefined
  return p ? `${p.title}, ${p.holder}` : (id ?? 'necunoscut')
}
const placeName = (store: Store, id: string): string => store.workPoints.get(id)?.display_name ?? id
const entry = (at: string, kind: EntryKind, who: string, text: string, mode: LogEntry['mode'] = null): LogEntry => ({ at, kind, kind_label: ENTRY_LABEL[kind], who, text, mode })

/** The incidents the session may see, newest first: issues somebody opened or acted on, and evacuations. */
export function incidentRows(store: Store, now: Date, scope: Scope): IncidentRow[] {
  const rows: IncidentRow[] = issueSpans(store, now, scope).map((s) => ({
    key: s.key,
    title: `${placeName(store, s.work_point_id)}: ${KIND_TITLE[s.kind] ?? s.kind}`,
    place: placeName(store, s.work_point_id),
    severity: s.severity,
    opened_at: s.start,
    closed_at: s.end,
    acted: s.acted,
    exercise: false,
  }))
  if (isAll(scope)) {
    for (const e of sigurantaState(store).evacuations) rows.push({ key: `evacuare:${e.id}`, title: `${e.exercise ? 'EXERCIȚIU · ' : ''}Evacuare: ${e.zone}`, place: e.zone, severity: 3, opened_at: e.started_at, closed_at: e.ended_at, acted: true, exercise: e.exercise })
  }
  // one row per key and start, newest first
  const seen = new Set<string>()
  return rows.sort((a, b) => b.opened_at.localeCompare(a.opened_at)).filter((r) => (seen.has(`${r.key}@${r.opened_at}`) ? false : (seen.add(`${r.key}@${r.opened_at}`), true)))
}

const KIND_TITLE: Partial<Record<IssueKind, string>> = {
  sector_aglomerat: 'sector aglomerat',
  coada_poarta: 'coadă la poartă',
  stoc_scazut: 'stoc scăzut',
  bloc_sanitar: 'bloc sanitar indisponibil',
  intarziere_artist: 'artist întârziat',
  coada_inainte_de_scena: 'coadă înainte de scenă',
  sector_final_noapte: 'sector la final de noapte',
  fluxuri_incrucisate: 'fluxuri încrucișate',
  factura_restanta: 'factură restantă',
  buget_depasit: 'buget depășit',
  raport_coada: 'coadă raportată din teren',
  raport_stoc: 'lipsă de stoc raportată din teren',
  raport_incident: 'incident raportat din teren',
  raport_ajutor: 'cerere de ajutor din teren',
}

/** The timeline of one incident: who saw it, who decided, who was sent and what each answered, and when it closed. A pure read. */
export function incidentLog(store: Store, now: Date, scope: Scope, key: string, openedAt?: string): Result<IncidentLog> {
  if (key.startsWith('evacuare:')) return isAll(scope) ? evacuationLog(store, now, key) : fail('INCIDENT_NOT_FOUND', 'Incidentul nu există sau nu ține de partea ta.')
  const spans = issueSpans(store, now, scope).filter((s) => s.key === key).sort((a, b) => b.start.localeCompare(a.start))
  // an issue somebody acted on that has gone but is not written as settled yet has no span of its own: it is read from the action's record
  const h = controlState(store).handled.filter((x) => x.key === key).sort((a, b) => b.at.localeCompare(a.at))[0]
  const fromRecord: IssueSpan | undefined = h && (isAll(scope) || scope.post_ids.has(h.by_post_id)) ? { key, kind: h.kind, work_point_id: h.work_point_id, severity: 2, start: startOfHandled(store, h), end: h.resolved_at ?? (issuesAt(store, now).some((i) => i.key === key) ? null : now.toISOString()), acted: true } : undefined
  // An archived row can refer to an older occurrence at the same place. Never silently export the latest one.
  const span = openedAt === undefined ? spans[0] ?? fromRecord : spans.find(s => s.start === openedAt && s.end !== null)
  if (!span || !issueAllowed(store, scope, key, now)) return fail('INCIDENT_NOT_FOUND', 'Incidentul nu există sau nu ține de partea ta.')
  const place = placeName(store, span.work_point_id)
  const events = operationalJournal(store).filter((e) => e.data.issue_key === key && Date.parse(e.at) >= Date.parse(span.start) - 5 * MIN && (span.end === null || Date.parse(e.at) <= Date.parse(span.end) + 2 * MIN))
  const active = issuesAt(store, now).find((i) => i.key === key)
  const chain = (span.end === null ? active?.chain : undefined) ?? chainFor(store, span.kind, span.work_point_id, span.severity, new Date(span.start))
  const entries: LogEntry[] = []
  entries.push(entry(span.start, 'vazut', chain.noticed_by ? person(store, chain.noticed_by.id) : 'Event Control', `Problema apare la ${place}.${chain.decides ? ` Decide: ${person(store, chain.decides.id)}.` : ''}`))
  for (const e of events) {
    const d = e.data
    if (e.type === 'control.issue_opened') entries.push(entry(e.at, 'info', person(store, e.actor), `Problema e preluată: ${String(d.headline ?? '')}`))
    else if (e.type === 'control.action_taken') {
      const decision = typeof d.decision_id === 'string' ? store.decisions.get(d.decision_id) : undefined
      entries.push(entry(e.at, 'decis', person(store, e.actor), `${String(d.label ?? 'Decizie')}. ${String(d.effect ?? '')}${decision?.why ? ` Motiv: ${decision.why}` : ''}`.trim()))
    } else if (e.type === 'control.issue_resolved') entries.push(entry(e.at, 'inchis', 'Event Control', 'Cifrele au coborât sub prag: zona s-a degajat.'))
  }
  const from = Date.parse(span.start) - 5 * MIN
  const requests = terenState(store).requests.filter((r) => r.issue_key === key && Date.parse(r.created_at) >= from && (span.end === null || Date.parse(r.created_at) <= Date.parse(span.end) + 2 * MIN))
  entries.push(...requestEntries(store, requests, now))
  entries.sort((a, b) => a.at.localeCompare(b.at))
  if (span.end && !entries.some((e) => e.kind === 'inchis')) entries.push(entry(span.end, 'inchis', 'Event Control', 'Problema s-a încheiat.'))
  return {
    ok: true,
    value: { key, title: `${place}: ${KIND_TITLE[span.kind] ?? span.kind}`, place, kind: span.kind, severity: span.severity, opened_at: span.start, closed_at: span.end, minutes: Math.max(0, Math.round(((span.end ? Date.parse(span.end) : now.getTime()) - Date.parse(span.start)) / MIN)), exercise: false, entries, note: NOTE },
  }
}

function requestEntries(store: Store, requests: ReturnType<typeof terenState>['requests'], now: Date): LogEntry[] {
  const out: LogEntry[] = []
  for (const r of requests) {
    const who = person(store, r.post_id)
    const mode: LogEntry['mode'] = r.mode === 'real' ? 'real' : 'simulat'
    out.push(entry(r.created_at, 'trimis', r.by_label, `Cerere către ${who}: mergi la ${placeName(store, r.to_work_point_id)} (de la ${placeName(store, r.from_work_point_id)}).`, mode))
    if (r.answer?.kind === 'primit') out.push(entry(r.answer.at, 'confirmat', who, 'A primit și pleacă.', mode))
    else if (r.answer?.kind === 'refuzat') {
      const reason = r.answer.reason === 'fara_raspuns' ? 'nu a răspuns la timp' : isRefusalReason(r.answer.reason) ? REFUSAL_REASONS[r.answer.reason] : 'fără motiv'
      out.push(entry(r.answer.at, 'refuzat', who, r.answer.reason === 'fara_raspuns' ? 'Fără răspuns în fereastra de timp.' : `Nu poate: ${reason}.`, mode))
    } else if (Date.parse(r.expires_at) <= now.getTime()) out.push(entry(r.expires_at, 'refuzat', who, 'Fără răspuns în fereastra de timp.', mode))
    if (r.answer?.kind === 'primit') {
      const arrival = r.arrived_at ?? new Date(Date.parse(r.answer.at) + travelMs(store, r.from_work_point_id, r.to_work_point_id)).toISOString()
      if (Date.parse(arrival) <= now.getTime() && requestState(store, r, now) !== 'cerut') out.push(entry(arrival, 'ajuns', who, `A ajuns la ${placeName(store, r.to_work_point_id)}.`, mode))
    }
  }
  return out
}

function evacuationLog(store: Store, now: Date, key: string): Result<IncidentLog> {
  const id = key.slice('evacuare:'.length)
  const e = sigurantaState(store).evacuations.find((x) => x.id === id)
  if (!e) return fail('INCIDENT_NOT_FOUND', 'Incidentul nu există sau nu ține de partea ta.')
  const entries: LogEntry[] = []
  const start = Date.parse(e.started_at)
  // the question that started it: the latest „cerută” of this zone before the start, after the start of any earlier evacuation (each question is used once)
  const earlier = Math.max(0, ...sigurantaState(store).evacuations.filter((x) => Date.parse(x.started_at) < start).map((x) => Date.parse(x.started_at)))
  const askedAt = operationalJournal(store).filter((j) => j.type === 'siguranta.evacuation_asked' && !j.data.evacuation_id && j.data.zone === e.zone && Date.parse(j.at) <= start && Date.parse(j.at) >= start - 5 * MIN && Date.parse(j.at) > earlier).map((j) => j.seq ?? 0)
  const startAsk = Math.max(0, ...askedAt)
  for (const j of operationalJournal(store)) {
    if (!j.type.startsWith('siguranta.evacuation_')) continue
    const d = j.data
    const mine = d.evacuation_id === id || (j.type === 'siguranta.evacuation_asked' && !d.evacuation_id && (j.seq ?? -1) === startAsk)
    if (!mine) continue
    const kind: EntryKind = j.type.endsWith('ended') ? 'inchis' : j.type.endsWith('started') ? 'decis' : 'info'
    entries.push(entry(j.at, kind, String(d.by ?? person(store, j.actor)), String(d.label ?? j.type)))
  }
  entries.push(entry(e.started_at, 'vazut', e.started_by, `Motiv: ${e.reason_text ? `${e.reason_text} (${e.reason})` : e.reason}. Plan: ${e.plan.people} oameni, ${e.plan.routes.length} trasee, ${String(e.plan.clear_minutes).replace('.', ',')} minute estimate.`))
  if (e.announcement_id) {
    const a = terenState(store).announcements.find((x) => x.id === e.announcement_id)
    if (a) entries.push(entry(a.created_at, 'anunt', a.by_label, `Anunț către participanți: „${a.title}”.`))
  }
  entries.push(...requestEntries(store, terenState(store).requests.filter((r) => r.issue_key === key), now))
  entries.sort((a, b) => a.at.localeCompare(b.at))
  return {
    ok: true,
    value: { key, title: `${e.exercise ? 'EXERCIȚIU · ' : ''}Evacuare: ${e.zone}`, place: e.zone, kind: 'evacuare', severity: 3, opened_at: e.started_at, closed_at: e.ended_at, minutes: Math.max(0, Math.round(((e.ended_at ? Date.parse(e.ended_at) : now.getTime()) - start) / MIN)), exercise: e.exercise, entries, note: `${NOTE} Planul rămâne un plan de demo: decizia aparține responsabilului de siguranță.` },
  }
}

const COLUMNS = ['Incident', 'Ora', 'Pas', 'Cine', 'Ce s-a întâmplat', 'Răspuns']

/** The CSV of one incident, like the money exports: `;`, UTF-8 with a BOM. A simulated answer says so in its own column. */
export function incidentCsv(log: IncidentLog): { filename: string; body: string } {
  const rows: Cell[][] = log.entries.map((e) => [log.title, e.at, e.kind_label, e.who, e.text, e.mode === 'simulat' ? 'simulat' : e.mode === 'real' ? 'real' : ''])
  const safe = log.key.replace(/[^a-z0-9_-]+/gi, '-').slice(0, 60)
  return { filename: `scena-jurnal-incident-${safe}.csv`, body: toCsv(COLUMNS, rows) }
}
