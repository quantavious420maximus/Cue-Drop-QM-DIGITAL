import { isFinanceKind } from '../../domain/control/issue-groups'
import type { ControlView, IssueCard } from '../../domain/control/view'
import { formatMoney } from '../../lib/i18n/lang'
import type { Lang } from '../../lib/i18n/lang'
import type { Layer } from './festival-overview'

export type Note = { label: string; tone?: 'warning' | 'critical'; rank?: number }
export type Notes = ReadonlyMap<string, Note>
export type Sale = { id: string; bani: number }

export function attentionOrder(a: IssueCard, b: IssueCard) {
  return Number(!!a.progress) - Number(!!b.progress) || b.severity - a.severity || Number(isFinanceKind(a.kind)) - Number(isFinanceKind(b.kind)) || a.since.localeCompare(b.since)
}

export function mapNotes(layer: Layer, view: ControlView, sales: Sale[] | null | undefined, lang: Lang, num: (n: number) => string) {
  const en = lang === 'en'
  const out = new Map<string, Note>()
  switch (layer) {
    case 'overview':
    case 'issues': {
      const active = view.issues.filter(c => !isFinanceKind(c.kind) && c.progress?.stage !== 'rezolvat').sort(attentionOrder)
      for (const c of layer === 'overview' ? active.slice(0, 1) : active) {
        if (out.has(c.work_point_id)) continue
        out.set(c.work_point_id, { label: c.progress ? (en ? 'In progress' : 'În lucru') : '', tone: c.severity === 3 ? 'critical' : 'warning', rank: c.severity + 8 })
      }
      break
    }
    case 'sectors':
      for (const s of view.sectors) out.set(s.id, { label: num(s.people) + ' · ' + Math.round(100*s.fill) + '%', rank: s.fill })
      break
    case 'gates':
      for (const g of view.gates) out.set(g.id, { label: g.queue ? num(g.queue) + (en ? ' waiting' : ' la coadă') : (en ? 'No queue' : 'Fără coadă'), rank: g.queue / (g.queue + 1) })
      break
    case 'stock':
      for (const s of view.stock) out.set(s.id, { label: Math.round(s.stock * 100) + (en ? '% left' : '% stoc'), tone: s.stock < .1 ? 'critical' : s.stock < .2 ? 'warning' : undefined, rank: 1 - s.stock })
      break
    case 'team':
      for (const [id, count] of Object.entries(view.dutyByPlace ?? {})) out.set(id, { label: num(count) + (en ? ' on shift' : ' în tură'), rank: count / (count + 1) })
      break
    case 'stages':
      for (const s of view.programme.stages) out.set(s.id, { label: s.now?.artist ?? (s.next ? s.next.start + ' · ' + s.next.artist : en ? 'No upcoming show' : 'Fără concert programat') })
      break
    case 'sales':
      for (const p of sales ?? []) out.set(p.id, { label: formatMoney(lang, p.bani), rank: p.bani / (p.bani + 1) })
  }
  return out
}
