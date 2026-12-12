'use client'

import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { useT } from '../../lib/i18n/client'
import type { Key } from '../../lib/i18n'
import { NavIcon } from '../ds/app-sidebar'
import { CardIllustration } from '../ds/card-art'
import { DeskIcon, LogState, SeverityMark } from './desk-elements'
import { filterItems, matchesFilter, type AlertItem, type DeskItem, type Filter, type LogItem } from './desk-model'
import { IncidentLink } from './incident-link'
import './incidents.css'

const filters: Record<'alerts' | 'log', [Filter, Key, string][]> = {
  alerts: [['all', 'desk.all', 'probleme'], [3, 'desk.urgent', 'urgent'], [2, 'desk.important', 'important'], [1, 'desk.watch', 'watch']],
  log: [['all', 'desk.all', 'all'], ['open', 'desk.opened', 'open'], ['closed', 'desk.closed', 'closed'], [3, 'desk.urgent', 'urgent']],
}

function AlertDetails({ row, close }: { row: AlertItem; close: () => void }) {
  const { t } = useT()
  return <div className="id-details" data-testid="incident-details">
    <div className="id-meta"><SeverityMark level={row.severity} t={t} /><span>{row.category}</span></div>
    <h3 className="id-focus">{row.title}</h3>
    {!row.rules && <p className="id-desc">{row.detail}</p>}
    {row.rules && <dl className="id-compare">{row.rules.map((rule, i) =>
      <div key={i}><dt>{rule.document}</dt><dd>{rule.value}</dd></div>
    )}</dl>}
    {row.tasks && <details className="id-disclosure">
      <summary>{t('sem.group.show')} <DeskIcon name="down" /></summary>
      <ul className="id-people">{row.tasks.map(person =>
        <li key={person.id} data-testid="sem-child" data-task={person.id}>
          <strong>{person.owner}</strong>
          <span data-level={person.severity}>{t(person.severity === 3 ? 'sem.child.late' : 'sem.child.soon')}</span>
          <span>{person.deadline}</span>
          <IncidentLink className="id-link" href={person.href} onNavigate={close}>{t('sem.resolve', { where: row.category })}</IncidentLink>
        </li>)}
      </ul>
    </details>}
    <IncidentLink href={row.href} onNavigate={close} className="id-action" data-testid="incident-action">
      {row.action}<DeskIcon name="arrow" />
    </IncidentLink>
    {row.map && <IncidentLink className="id-secondary" href={row.map} onNavigate={close}><NavIcon slug="harta" />{t('lnk.map')}</IncidentLink>}
  </div>
}

function AlertMetric({ row }: { row: AlertItem }) {
  const { t } = useT()
  if (row.rules) {
    const values = [...new Set(row.rules.map(rule => rule.short ?? rule.value))]
    return <span className="id-metric">
      <span className="sr-only">{t('desk.conflict')}</span>
      <span>{values[0]}</span>
      {values.length > 1 && <><DeskIcon name="different" /><span>{values[1]}</span></>}
      {values.length > 2 && <small>+{values.length - 2}</small>}
    </span>
  }
  if (row.metric) return <span className="id-metric">{row.metric}</span>
  if (row.tasks) return <span className="id-compact" data-testid="sem-group-count">{row.sub}</span>
  return null
}

function AlertCard({ row, open }: { row: AlertItem; open: () => void }) {
  const { t } = useT()
  return <li className="id-card" data-testid={row.decision ? 'sem-group' : 'sem-row'} data-decision={row.decision}>
    <CardIllustration art={row.art} />
    <div className="id-card-top">
      <SeverityMark level={row.severity} t={t} />
      {row.map && <IncidentLink className="id-map" href={row.map} aria-label={t('lnk.map') + ' · ' + row.title} title={t('lnk.map')} data-testid="sem-place"><NavIcon slug="harta" /></IncidentLink>}
    </div>
    <button className="id-card-trigger" type="button" onClick={open} aria-haspopup="dialog">
      <strong className="id-card-title">{row.heading ?? row.title}</strong>
      <AlertMetric row={row} />
      <span className="id-card-more">{t(row.rules ? 'desk.compare' : 'desk.details')}<DeskIcon name="arrow" /></span>
    </button>
    <div className="id-card-foot">
      <IncidentLink href={row.href} className="id-destination" aria-label={row.action + ' · ' + row.title} title={row.action}>
        <NavIcon slug={row.source === 'antifrauda' ? 'anti-frauda' : row.source} />
        {row.category}<DeskIcon name="external" />
      </IncidentLink>
    </div>
  </li>
}

function LogCard({ row }: { row: LogItem }) {
  const { t } = useT()
  return <li className="id-card id-log-card" data-testid="jurnal-row">
    <IncidentLink href={row.href} aria-label={row.title + ' · ' + row.sub + ' · ' + t(row.closed ? 'jrn.closed' : 'jrn.open')}>
      <CardIllustration art={row.art} />
      <span className="id-card-top">
        <LogState row={row} t={t} />
        {row.severity === 3 && <SeverityMark level={row.severity} t={t} />}
      </span>
      <strong className="id-card-title">{row.heading}</strong>
      <span className="id-location"><DeskIcon name="pin" />{row.metric}</span>
      <span className="id-card-foot">
        <time dateTime={row.opened}><DeskIcon name="clock" />{row.sub}</time>
        <DeskIcon name="arrow" />
      </span>
    </IncidentLink>
  </li>
}

export function IncidentDesk({ items, mode, children }: { items: DeskItem[]; mode: 'alerts' | 'log'; children?: ReactNode }) {
  const { t, lang } = useT()
  const history = mode === 'log'
  const uid = useId()
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [panel, setPanel] = useState<'brief' | { alert: string } | null>(null)
  const search = useRef<HTMLInputElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const categories = [...new Set(items.map(item => item.category))].sort((a, b) => a.localeCompare(b, lang))
  const source = categories.includes(category) ? category : ''
  const visible = filterItems(items, filter, source, query)
  const selected = panel && panel !== 'brief' ? items.find((item): item is AlertItem => item.kind === 'alert' && item.id === panel.alert) : undefined
  const clear = () => {
    setFilter('all')
    setQuery('')
    setCategory('')
  }
  const close = () => dialog.current?.close()
  useEffect(() => {
    const modal = dialog.current
    if (!modal) return
    if (selected || panel === 'brief') {
      if (!modal.open) modal.showModal()
    } else if (modal.open) modal.close()
  }, [panel, selected])

  const label = t(history ? 'desk.searchLog' : 'desk.search')
  const grouping = t(history ? 'desk.anyPlace' : 'desk.anySource')
  return (
    <section className="id-layout id-inbox" data-testid={history ? 'jurnal-list' : 'sem-list'} aria-labelledby={uid}>
      <h2 className="sr-only" id={uid}>{t(history ? 'desk.log' : 'desk.alerts')}</h2>
      <div className="id-tool-row">
        <div className="id-totals" role="group" aria-label={t('desk.filters')} data-testid={history ? 'jurnal-kpis' : 'sem-kpis'}>
          {filters[mode].map(([value, name, test]) => (
            <button type="button" key={value} aria-pressed={filter === value} data-level={value}
              data-testid={history ? 'jurnal-kpi-' + test : 'sem-kpi-' + test}
              onClick={() => setFilter(filter === value ? 'all' : value)}>
              {value === 'all' ? <DeskIcon name="grid" /> : <i aria-hidden="true" />}
              <span>{t(name)}</span><strong>{items.filter(i => matchesFilter(i, value)).length}</strong>
            </button>
          ))}
        </div>
        <div className="id-tools">
          <div className="id-search">
            <DeskIcon name="search" />
            <input ref={search} value={query} aria-label={label} placeholder={label} onChange={e => setQuery(e.target.value)}
              onKeyDown={e => { if (e.key === 'Escape') setQuery('') }} />
            {query && <button type="button" aria-label={t('desk.clear')} onClick={() => { setQuery(''); search.current?.focus() }}><DeskIcon name="close" /></button>}
          </div>
          <label className="id-select">
            <DeskIcon name="filter" />
            <select aria-label={grouping} value={source} onChange={e => setCategory(e.target.value)}>
              <option value="">{grouping}</option>
              {categories.map(item => <option key={item} value={item}>{item}</option>)}
            </select>
            <DeskIcon name="down" />
          </label>
          <button type="button" className="id-brief" aria-haspopup="dialog" aria-label={t(history ? 'desk.aboutLog' : 'desk.daily')}
            title={t(history ? 'desk.aboutLog' : 'desk.daily')} onClick={() => setPanel('brief')}>
            <DeskIcon name={history ? 'info' : 'activity'} />{!history && <span>{t('desk.brief')}</span>}
          </button>
        </div>
      </div>
      <span role="status" className="sr-only">{visible.length + ' / ' + items.length}</span>
      {visible.length ? <ul className="id-cards" data-mode={mode}>
        {visible.map(item => item.kind === 'alert'
          ? <AlertCard key={item.id} row={item} open={() => setPanel({ alert: item.id })} />
          : <LogCard key={item.id} row={item} />)}
      </ul> : <div className="id-empty" role="status">
        <DeskIcon name={items.length ? 'search' : 'ok'} />
        <h3>{t(items.length ? 'desk.empty' : history ? 'desk.log' : 'desk.healthy')}</h3>
        <p>{t(items.length ? 'desk.emptyHint' : history ? 'jrn.none' : 'desk.none')}</p>
        {!!items.length && <button type="button" className="id-secondary" onClick={clear}>{t('desk.reset')}</button>}
      </div>}
      <dialog ref={dialog} className="id-modal" aria-label={selected ? selected.title : t(history ? 'desk.aboutLog' : 'desk.daily')}
        onClose={() => setPanel(null)} onClick={e => { if (e.target === e.currentTarget) close() }}>
        <div className="id-modal-body">
          <button type="button" className="id-close" aria-label={t('desk.close')} onClick={close}><DeskIcon name="close" /></button>
          {selected ? <AlertDetails row={selected} close={close} /> : panel === 'brief' && (history
            ? <div className="id-note"><h3>{t('desk.aboutLog')}</h3><p>{t('desk.aboutLogText')}</p><p>{t('desk.sim')}</p></div>
            : <>{children}<details className="id-disclosure" data-testid="sem-about">
              <summary>{t('desk.about')}<DeskIcon name="down" /></summary>
              <p>{t('desk.aboutText')}</p>
            </details></>)}
        </div>
      </dialog>
    </section>
  )
}
