import type { Severity, Source } from '../../domain/consola/types'
import type { IncidentRow } from '../../domain/siguranta/incident-log'
import type { Lang } from '../../lib/i18n/lang'
import { formatDate } from '../../lib/i18n/lang'
import type { TFn } from '../../lib/i18n'

import type { CardArt } from '../ds/card-art'
export type { CardArt } from '../ds/card-art'

type Item = {
  id: string
  title: string
  sub: string
  severity: Severity
  category: string
  href: string
  art: CardArt
  heading?: string
  metric?: string
}

export type AlertItem = Item & {
  kind: 'alert'
  source: Source
  action: string
  detail: string
  map?: string
  rules?: { value: string; document: string; short?: string }[]
  decision?: string
  tasks?: { id: string; owner: string; severity: Severity; deadline: string; href: string }[]
}

export type LogItem = Item & {
  kind: 'log'
  opened: string
  closed: string | null
  exercise: boolean
  department?: string
}

export type DeskItem = AlertItem | LogItem
export type Filter = 'all' | 'open' | 'closed' | Severity

export function matchesFilter(item: DeskItem, filter: Filter) {
  if (filter === 'all') return true
  if (typeof filter === 'number') return item.severity === filter
  return item.kind === 'log' && (filter === 'closed' ? !!item.closed : !item.closed)
}

const fold = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export function filterItems(items: DeskItem[], filter: Filter, category: string, search: string) {
  const tokens = fold(search.trim()).split(/\s+/).filter(Boolean)
  return items.filter(row => {
    if (!matchesFilter(row, filter) || (category && row.category !== category)) return false
    if (!tokens.length) return true
    const details = row.kind === 'log'
      ? [row.opened, row.closed, row.department]
      : [row.detail, ...row.tasks?.map(task => task.owner) ?? [], ...row.rules?.map(rule => rule.value + ' ' + rule.document) ?? []]
    const haystack = fold([row.title, row.heading, row.metric, row.sub, row.category, ...details].join(' '))
    return tokens.every(word => haystack.includes(word))
  })
}

/** Timestamps use the same event wall clock as the map and its CSV, including over midnight. */
export function stamp(iso: string, lang: Lang, withSeconds = false) {
  return formatDate(lang, iso, 'UTC') + ' · ' + iso.slice(11, withSeconds ? 19 : 16)
}

export function elapsed(from: string, to: string, t: TFn) {
  const total = Math.floor(Date.parse(to) / 1000) - Math.floor(Date.parse(from) / 1000)
  if (!(total > 0)) return t('desk.minute')
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor(total / 60) % 60
  const seconds = total % 60
  return [hours && hours + ' h', minutes && minutes + ' min', seconds && seconds + ' s'].filter(Boolean).join(' ')
}

export function logHref(row: Pick<IncidentRow, 'key' | 'opened_at' | 'closed_at'>, csv = false) {
  const path = '/consola/jurnal/' + encodeURIComponent(row.key) + (csv ? '/csv' : '')
  // Persist the precise occurrence of a closed issue. A live issue's telemetry can still revise its start.
  return row.closed_at && !row.key.startsWith('evacuare:') ? path + '?start=' + encodeURIComponent(row.opened_at) : path
}
