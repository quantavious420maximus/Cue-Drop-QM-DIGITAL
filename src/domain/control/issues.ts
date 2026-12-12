import { listReports } from '../incident/report'
import { slotWorkPointId } from '../structura/where'
import type { Store } from '../store'
import { minutesText } from '../incident/types'
import { chainFor, procedureOf } from './chain'
import { suggestActions } from './suggest'
import { programmeReadings } from './programme-issues'
import { financeNow } from '../financiar/clock'
import { financeIssues } from '../financiar/issues'
import { controlState } from './state'
import { reportReadings } from '../teren/report-readings'
import { densityRow, densitySeverity, densityText } from '../siguranta/density'
import { telemetryTrace } from './telemetry'
import type { Issue, IssueKind, Telemetry } from './types'

/** The thresholds that turn a number into an issue, in one place. Severity 3 is the most urgent. */
export const THRESHOLDS = {
  /** Sector fill from 0 to 1. */
  sector: { s2: 0.85, s3: 0.95 },
  /** People waiting at a gate. */
  gate_queue: { s2: 400, s3: 900 },
  /** Stock from 0 to 1: under these a bar or a stand is running out. */
  stock: { s2: 0.2, s3: 0.1 },
  /** A sanitary block: crowded is only shown on the map, out of order is worth acting on. */
  sanitary: { indisponibil: 3 },
} as const

type Level = 0 | 1 | 2 | 3

const level = (value: number, s2: number, s3: number): Level => (value >= s3 ? 3 : value >= s2 ? 2 : 0)
const lowLevel = (value: number, s2: number, s3: number): Level => (value < s3 ? 3 : value < s2 ? 2 : 0)

interface Reading {
  kind: IssueKind
  work_point_id: string
  severity: Level
}

/** What is wrong at one moment, without a history: one reading per place that crosses a threshold. */
export function readings(t: Telemetry): Reading[] {
  const out: Reading[] = []
  for (const s of t.sectors) out.push({ kind: 'sector_aglomerat', work_point_id: s.id, severity: level(s.fill, THRESHOLDS.sector.s2, THRESHOLDS.sector.s3) })
  for (const g of t.gates) out.push({ kind: 'coada_poarta', work_point_id: g.id, severity: level(g.queue, THRESHOLDS.gate_queue.s2, THRESHOLDS.gate_queue.s3) })
  if (t.open) for (const b of [...t.bars, ...t.stands]) out.push({ kind: 'stoc_scazut', work_point_id: b.id, severity: lowLevel(b.stock, THRESHOLDS.stock.s2, THRESHOLDS.stock.s3) })
  for (const b of t.sanitary) out.push({ kind: 'bloc_sanitar', work_point_id: b.id, severity: b.status === 'indisponibil' ? THRESHOLDS.sanitary.indisponibil : 0 })
  return out.filter((r) => r.severity > 0)
}

export const issueKey = (kind: IssueKind, workPointId: string): string => `${kind}:${workPointId}`

const pct = (n: number): number => Math.round(n * 100)

function headline(store: Store, r: Reading, t: Telemetry): string {
  const name = store.workPoints.get(r.work_point_id)?.display_name ?? r.work_point_id
  switch (r.kind) {
    case 'sector_aglomerat': {
      const sector = t.sectors.find((s) => s.id === r.work_point_id)
      const row = sector ? densityRow(store, sector) : null
      return `${name} e plin în proporție de ${pct(sector?.fill ?? 0)}%${row ? `, ${densityText(row.density)} (estimat)${row.step_label ? `, treapta „${row.step_label}”` : ''}` : ''}`
    }
    case 'coada_poarta':
      return `Coadă de ${t.gates.find((g) => g.id === r.work_point_id)?.queue ?? 0} de oameni la ${name}`
    case 'stoc_scazut': {
      const b = [...t.bars, ...t.stands].find((x) => x.id === r.work_point_id)
      const left = b?.minutes_left
      return `Stoc scăzut la ${name}: ${pct(b?.stock ?? 0)}%${left !== null && left !== undefined ? `, ajunge cam ${left} de minute` : ''}`
    }
    case 'bloc_sanitar':
      return `${name} e indisponibil`
    case 'intarziere_artist':
    case 'coada_inainte_de_scena':
    case 'sector_final_noapte':
    case 'fluxuri_incrucisate':
    case 'factura_restanta':
    case 'buget_depasit':
    case 'raport_coada':
    case 'raport_stoc':
    case 'raport_incident':
    case 'raport_ajutor':
      return name
  }
}

/** The start of the stretch the condition has held until the newest step: walks the trace back while it still holds. */
export function sinceOf(trace: Telemetry[], kind: IssueKind, workPointId: string, store?: Store): string {
  let at = trace[trace.length - 1].at
  for (let i = trace.length - 1; i >= 0; i--) {
    const byDensity = !!store && kind === 'sector_aglomerat' && densitySeverity(store, trace[i], workPointId) > 0
    if (!byDensity && !readings(trace[i]).some((x) => x.kind === kind && x.work_point_id === workPointId)) break
    at = trace[i].at
  }
  return at
}

interface ReportReading {
  kind: IssueKind
  work_point_id: string
  severity: 1 | 2 | 3
  since: string
  label: string
}

/** The artist who is late: the one signal that comes from the rest of the app, not from the day's numbers. */
function artistReadings(store: Store): ReportReading[] {
  const out: ReportReading[] = []
  for (const r of listReports(store)) {
    if (r.kind !== 'intarziere' || r.status === 'rezolvat') continue
    const place = slotWorkPointId(store, store.slots.get(r.slot_id))
    if (place) out.push({ kind: 'intarziere_artist', work_point_id: place, severity: 2 as const, since: r.created_at, label: `${r.act_name} întârzie ${minutesText(r.minutes ?? 0)}` })
  }
  return out
}

/**
 * What needs attention at `now`, worst first. Worked out from the telemetry and from the artists' reports, never stored: an issue is
 * written down only when somebody acts on it. Nothing here writes to the store.
 */
export function issuesAt(store: Store, now: Date, trace: Telemetry[] = telemetryTrace(store, now)): Issue[] {
  const t = trace[trace.length - 1]
  const out: Issue[] = []
  const fromProgramme = programmeReadings(store, now, t)
  // the density steps (persons per m²) raise a sector issue of their level too, when they are higher than what the fill alone gives
  const byFill = readings(t)
  const generic = [
    ...byFill.map((r) => (r.kind === 'sector_aglomerat' ? { ...r, severity: Math.max(r.severity, densitySeverity(store, t, r.work_point_id)) as Reading['severity'] } : r)),
    ...t.sectors.filter((s) => densitySeverity(store, t, s.id) > 0 && !byFill.some((r) => r.kind === 'sector_aglomerat' && r.work_point_id === s.id)).map((s): Reading => ({ kind: 'sector_aglomerat', work_point_id: s.id, severity: densitySeverity(store, t, s.id) })),
  ]
  for (const r of generic) {
    // the programme's closer watch of the main stage's sector takes the place of the ordinary reading when it is at least as grave
    if (r.kind === 'sector_aglomerat' && fromProgramme.some((p) => p.kind === 'sector_final_noapte' && p.work_point_id === r.work_point_id && p.severity >= r.severity)) continue
    // the same for the queue at the first entrance in the hour before the first main stage set
    if (r.kind === 'coada_poarta' && fromProgramme.some((p) => p.kind === 'coada_inainte_de_scena' && p.work_point_id === r.work_point_id && p.severity >= r.severity)) continue
    const severity = r.severity as 1 | 2 | 3
    const chain = chainFor(store, r.kind, r.work_point_id, severity, now)
    const base = { key: issueKey(r.kind, r.work_point_id), kind: r.kind, work_point_id: r.work_point_id, severity, since: sinceOf(trace, r.kind, r.work_point_id, store), headline: headline(store, r, t), chain, procedure_id: procedureOf(r.kind) }
    out.push({ ...base, suggested_actions: suggestActions(store, base, t, now) })
  }
  for (const r of [...artistReadings(store), ...fromProgramme]) {
    const chain = chainFor(store, r.kind, r.work_point_id, r.severity, now)
    const base = { key: issueKey(r.kind, r.work_point_id), kind: r.kind, work_point_id: r.work_point_id, severity: r.severity, since: r.since, headline: r.label, chain, procedure_id: procedureOf(r.kind) }
    out.push({ ...base, suggested_actions: suggestActions(store, base, t, now) })
  }
  // what people on the ground reported: the chain is built around the post that reported it
  for (const r of reportReadings(store, now)) {
    const gate = r.kind === 'raport_coada' ? t.gates.find((g) => g.id === r.work_point_id) : null
    const noticed = store.posts.get(r.by_post_id) ?? null
    const chain = chainFor(store, r.kind, r.work_point_id, r.severity, now, noticed)
    const base = { key: issueKey(r.kind, r.work_point_id), kind: r.kind, work_point_id: r.work_point_id, severity: r.severity, since: r.since, headline: gate?.queue ? `${r.label} · ${gate.queue} persoane în așteptare` : r.label, chain, procedure_id: procedureOf(r.kind) }
    out.push({ ...base, suggested_actions: suggestActions(store, base, t, now), report: { note: r.note, confirmations: r.confirmations, by_post_id: r.by_post_id } })
  }
  // the accounts are read at the simulated instant, on their own calendar (`financeNow`), not at the real date
  out.push(...financeIssues(store, financeNow(store, now)))
  return out.sort((a, b) => b.severity - a.severity || a.since.localeCompare(b.since) || a.key.localeCompare(b.key))
}

/** Whether somebody already acted on an issue and it is still open. */
export const handledOpen = (store: Store, key: string) => controlState(store).handled.find((h) => h.key === key && h.resolved_at === null) ?? null
