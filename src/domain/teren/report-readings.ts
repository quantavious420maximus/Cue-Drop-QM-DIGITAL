import type { Store } from '../store'
import { controlState } from '../control/state'
import type { IssueKind } from '../control/types'
import { MIN, terenState } from './state'
import { REPORT_LABEL, type FieldReport, type ReportKind } from './types'

/** A field report stays an issue this long after the last time somebody reported it, and a few minutes after somebody acted on it. */
export const REPORT_TTL_MIN = 45
export const AFTER_ACTION_MIN = 10

export const reportIssueKind = (kind: ReportKind): IssueKind => `raport_${kind}` as IssueKind
export const isReportKind = (kind: string): boolean => kind.startsWith('raport_')

export interface ReportReading {
  kind: IssueKind
  work_point_id: string
  severity: 1 | 2 | 3
  since: string
  label: string
  by_post_id: string
  note: string
  confirmations: number
}

/** The reports that are issues at `now`: not older than the lifetime, not acted on long ago. Several of one kind at one place are one issue (the worst, from the first). Pure. */
export function reportReadings(store: Store, now: Date): ReportReading[] {
  const t = now.getTime()
  const handled = controlState(store).handled
  const by = new Map<string, FieldReport[]>()
  for (const r of terenState(store).reports) {
    if (Date.parse(r.at) > t || t - Date.parse(r.last_at) > REPORT_TTL_MIN * MIN) continue
    const key = `${reportIssueKind(r.kind)}:${r.work_point_id}`
    const acted = handled.find((h) => h.key === key && Date.parse(h.at) >= Date.parse(r.at))
    if (acted && t - Date.parse(acted.at) > AFTER_ACTION_MIN * MIN) continue
    by.set(key, [...(by.get(key) ?? []), r])
  }
  return [...by.values()].map((list) => {
    const first = [...list].sort((a, b) => a.at.localeCompare(b.at))[0]
    const confirmations = list.reduce((n, r) => n + r.confirmations, 0)
    const place = store.workPoints.get(first.work_point_id)?.display_name ?? first.work_point_id
    return { kind: reportIssueKind(first.kind), work_point_id: first.work_point_id, severity: Math.max(...list.map((r) => r.severity)) as 1 | 2 | 3, since: first.at, label: `${REPORT_LABEL[first.kind]} la ${place}${confirmations > 0 ? ` (+${confirmations} ${confirmations === 1 ? 'confirmare' : 'confirmări'})` : ''}`, by_post_id: first.by_post_id, note: first.note, confirmations }
  })
}
