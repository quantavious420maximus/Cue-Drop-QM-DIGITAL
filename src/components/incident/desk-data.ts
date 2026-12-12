import { groupSignals, taskIdOf } from '../../domain/consola/signal-groups'
import type { Signal, Source } from '../../domain/consola/types'
import { zoneByParam } from '../../domain/control/zone-level'
import { detectConflicts } from '../../domain/juridic/conflicts'
import { showDue } from '../../domain/logistica/time'
import type { IncidentRow } from '../../domain/siguranta/incident-log'
import type { Store } from '../../domain/store'
import type { TFn } from '../../lib/i18n'
import { trSignal as tr } from '../../lib/i18n/glossary-signals'
import { formatDate, localeOf, type Lang } from '../../lib/i18n/lang'
import { ruleName } from '../../lib/i18n/rule-name'
import { logHref, stamp, type AlertItem, type CardArt, type LogItem } from './desk-model'

function mapHref(store: Store, id: string) {
  return '/control?' + (zoneByParam(store, id) ? 'zona' : 'loc') + '=' + encodeURIComponent(id)
}

function displayRule(key: string, value: string, t: TFn, lang: Lang) {
  if (key === 'age' && /^\d+$/.test(value)) return t('desk.age', { n: value })
  if (lang === 'en' && /^\d+ (?:zi|zile)$/.test(value)) return value.replace(/ zile$/, ' days').replace(/ zi$/, ' day')
  if (/^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value))) return formatDate(lang, value, 'UTC')
  return value
}

const sourceArt: Record<Source, CardArt> = {
  juridic: 'report', clipuri: 'film', recomandari: 'box', logistica: 'pin',
  antifrauda: 'shield', suport: 'people', lansare: 'ticket',
}

function logArt(key: string): CardArt {
  if (key.startsWith('factura_restanta:')) return 'report'
  if (key.startsWith('buget_depasit:')) return 'chart'
  if (key.startsWith('intarziere_artist:')) return 'mic'
  if (key.startsWith('evacuare:')) return 'shield'
  if (/^(stoc_scazut|raport_stoc):/.test(key)) return 'box'
  if (/^(coada_|sector_|fluxuri|raport_coada)/.test(key)) return 'people'
  return 'pin'
}

/** Pass display data only, never the store, documents or raw decision records. */
export function alertItems(store: Store, signals: Signal[], lang: Lang, t: TFn): AlertItem[] {
  const conflicts = new Map(detectConflicts(store, { dataset: 'inventat' }).map(c => ['juridic:conflict:' + c.id, c]))
  const source = (key: Source) => t(`sem.src.${key}`)
  return groupSignals(store, signals).map((row): AlertItem => {
    if (row.kind === 'group') {
      const n = row.children.length
      const count = t(n % 100 >= 20 || n % 100 === 0 ? 'sem.group.many' : 'sem.group.few', { n })
      const late = row.late ? t(row.late === 1 ? 'sem.group.lateOne' : 'sem.group.late', { n: row.late }) : ''
      return {
        kind: 'alert', id: row.id, severity: row.severity, title: tr(lang, row.title), art: 'people',
        sub: [count, late].filter(Boolean).join(' · '), source: 'logistica', category: source('logistica'),
        detail: row.what ? t('sem.group.from', { what: tr(lang, row.what) }) : count,
        action: t('sem.group.decision'), href: row.href + '#' + encodeURIComponent(row.decision_id),
        decision: row.decision_id, map: mapHref(store, row.work_point_id),
        tasks: row.children.map(s => {
          const id = taskIdOf(s) ?? s.id
          return {
            id, owner: store.tasks.get(id)?.owner ?? tr(lang, s.title), severity: s.severity,
            deadline: s.due_at ? t('sem.due', { due: showDue(s.due_at, lang) }) : '', href: s.href,
          }
        }),
      }
    }
    const s = row.signal
    const category = source(s.source)
    const conflict = conflicts.get(s.id)
    const commonYear = conflict?.rules.every(r => /^\d{4}-\d{2}-\d{2}$/.test(r.value) &&
      Number.isFinite(Date.parse(r.value)) && r.value.slice(0, 4) === conflict.rules[0].value.slice(0, 4))
    const rules = conflict?.rules.map(r => ({
      value: displayRule(conflict.key, r.value, t, lang), document: r.document,
      short: commonYear ? new Intl.DateTimeFormat(localeOf(lang), { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(r.value)) : undefined,
    }))
    const detail = tr(lang, s.detail)
    const artist = s.href.startsWith('/consola/incident/')
    let art: CardArt = artist ? 'mic' : sourceArt[s.source]
    let heading: string | undefined
    let metric: string | undefined
    if (s.rule_key === 'age') art = 'badge'
    if (s.rule_key === 'checkin.fee') { art = 'payment'; heading = t('desk.fee') }
    if (s.rule_key === 'personalize.deadline') { art = 'ticket'; heading = t('desk.personalise') }
    if (s.rule_key === 'refund.deadline') { art = 'refund'; heading = t('desk.refund') }
    if (s.source === 'clipuri' && s.count) {
      heading = t('desk.moderation')
      metric = t(s.count === 1 ? 'desk.oneClip' : 'desk.manyClips', { n: s.count })
    }
    if (s.source === 'recomandari' && s.count) {
      heading = t('desk.unsold')
      metric = t(s.count === 1 ? 'desk.oneItem' : 'desk.manyItems', { n: s.count })
    }
    const action = conflict ? t('desk.legal') : artist ? t(s.pinned ? 'desk.decide' : 'desk.teams')
      : s.source === 'clipuri' ? t('desk.clips') : s.source === 'recomandari' ? t('desk.recommend')
      : t('sem.resolve', { where: category })
    return {
      kind: 'alert', id: s.id, severity: s.severity, category, source: s.source, action, art, heading, metric,
      title: s.rule_key ? ruleName(t, s.rule_key) : tr(lang, s.title),
      sub: rules ? [t('desk.conflict'), ...new Set(rules.map(r => r.value))].join(' · ') : detail,
      detail: rules ? t('desk.why') : detail,
      rules, href: conflict ? s.href + '#conflict-' + encodeURIComponent(conflict.id) : s.href,
      map: s.work_point_id ? mapHref(store, s.work_point_id) : undefined,
    }
  })
}

/** Distinguish the different departments that share the same finance work point. */
export function journalItem(store: Store, row: Pick<IncidentRow, 'key' | 'title' | 'place' | 'opened_at' | 'closed_at' | 'severity' | 'exercise'>, lang: Lang): LogItem {
  const dept = /^(?:factura_restanta|buget_depasit):(.+)$/.exec(row.key)?.[1]
  const department = dept ? store.departments.get(dept)?.name : undefined
  const place = tr(lang, row.place)
  const title = tr(lang, row.title)
  const label = title.startsWith(row.place + ': ') ? title.slice(row.place.length + 2) : title
  const heading = row.key.startsWith('evacuare:') ? title.split(': ')[0] : label.charAt(0).toUpperCase() + label.slice(1)
  return {
    id: row.key + '@' + row.opened_at, kind: 'log', severity: row.severity, category: place,
    art: logArt(row.key), heading, metric: department ?? place,
    title: department && title.startsWith(row.place + ':') ? department + title.slice(row.place.length) : title,
    sub: stamp(row.opened_at, lang), opened: row.opened_at, closed: row.closed_at,
    href: logHref(row), exercise: row.exercise, department,
  }
}
