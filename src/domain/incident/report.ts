import { append } from '../journal'
import { actSlug, slotsOfAct } from '../logistica/acts'
import type { Store } from '../store'
import { REPORT_REASONS, type ArtistReport, type ReportKind, type ReportReason, type Result } from './types'

type Err = { code: string; message: string }
const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message } as Err] })

export const MIN_DELAY = 5
export const MAX_DELAY = 360
export const MAX_NOTE = 300

export interface ReportInput {
  /** The act's id in links. */
  act: string
  kind: string
  minutes?: number | null
  reason?: string | null
  note?: string | null
}

export const listReports = (store: Store): ArtistReport[] => [...store.reports.values()].sort((a, b) => b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id))

export const getReport = (store: Store, id: string): ArtistReport | null => store.reports.get(id) ?? null

/** The newest report of the act that is not resolved. */
export const openReportOf = (store: Store, act: string): ArtistReport | null => listReports(store).find((r) => r.act === act && r.status !== 'rezolvat') ?? null

/**
 * What an artist (or the label or the manager) tells the organiser: „întârzii” with minutes, or „nu mai pot ajunge” with a reason.
 * A message the organiser has not answered yet is replaced by a newer one; one that already has a decision is not.
 */
export function reportFromArtist(store: Store, input: ReportInput, now: Date): Result<ArtistReport> {
  const slot = slotsOfAct(store, input.act).find((s) => s.change?.kind !== 'anulat')
  if (!slot) return fail('ACT_NOT_FOUND', 'Nu găsesc actul acesta în program.')
  if (input.kind !== 'intarziere' && input.kind !== 'anulare') return fail('BAD_KIND', 'Alege „Întârzii” sau „Nu mai pot ajunge”.')
  const kind: ReportKind = input.kind
  let minutes: number | null = null
  let reason: ReportReason | null = null
  if (kind === 'intarziere') {
    minutes = input.minutes ?? null
    if (minutes === null || !Number.isInteger(minutes) || minutes < MIN_DELAY || minutes > MAX_DELAY) return fail('BAD_MINUTES', `Scrie câte minute întârzii, un număr întreg între ${MIN_DELAY} și ${MAX_DELAY}.`)
  } else {
    if (!(REPORT_REASONS as readonly string[]).includes(input.reason ?? '')) return fail('BAD_REASON', 'Alege un motiv: transport, sănătate, tehnic sau altul.')
    reason = input.reason as ReportReason
  }
  const note = (input.note ?? '').trim()
  if (note.length > MAX_NOTE) return fail('NOTE_TOO_LONG', `Nota poate avea cel mult ${MAX_NOTE} de caractere.`)

  const open = openReportOf(store, input.act)
  if (open && open.status === 'in_lucru') return fail('ALREADY_DECIDED', 'Organizatorul a hotărât deja și echipele lucrează. Nu mai poți schimba anunțul acum.')
  if (open) {
    store.reports.delete(open.id)
    append(store, { type: 'artist.report_replaced', actor: `artist:${input.act}`, subject: `report:${open.id}`, data: { report_id: open.id, act: input.act }, synthetic: true }, now)
  }

  const report: ArtistReport = {
    id: crypto.randomUUID(),
    act: actSlug(slot.act),
    act_name: slot.act,
    slot_id: slot.id,
    kind,
    minutes,
    reason,
    note,
    created_at: now.toISOString(),
    status: 'nou',
    decision: null,
  }
  store.reports.set(report.id, report)
  append(
    store,
    { type: 'artist.reported', actor: `artist:${report.act}`, subject: `report:${report.id}`, data: { report_id: report.id, act: report.act, act_name: report.act_name, kind, minutes, reason, slot_id: slot.id, note }, synthetic: true },
    now,
  )
  return { ok: true, value: report }
}
