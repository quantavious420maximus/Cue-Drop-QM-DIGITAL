import type { ReactNode } from 'react'
import { Badge } from '../ds/badge'
import type { HourRow } from '../../domain/bani/revenue'
import { translate } from '../../lib/i18n'
import { tr } from '../../lib/i18n/glossary-pages'
import { DEFAULT_LANG, formatMoney, formatNumber, type Lang } from '../../lib/i18n/lang'

export const num = (n: number | null | undefined, lang: Lang = DEFAULT_LANG): string => (n === null || n === undefined ? 'n/a' : formatNumber(lang, Math.round(n)))

/**
 * Bani as whole lei: „12.345 lei” in Romanian, „RON 12,345” in English (the currency code, as English-language price lists write the leu).
 */
export const lei = (bani: number | null | undefined, lang: Lang = DEFAULT_LANG): string => {
  if (bani === null || bani === undefined) return 'n/a'
  const whole = Math.round(bani / 100)
  return lang === 'ro' ? `${new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 0 }).format(whole)} lei` : formatMoney(lang, whole * 100)
}

/** The word that stands next to every figure: simulated or live. A simulated figure is never printed without it. */
export function SourceBadge({ source, lang = DEFAULT_LANG }: { source: 'simulator' | 'live'; lang?: Lang }) {
  return source === 'simulator' ? <Badge tone="warn" data-testid="source-badge">{translate(lang, 'pg.money.src.sim')}</Badge> : <Badge tone="live" data-testid="source-badge">{translate(lang, 'pg.money.src.live')}</Badge>
}

/** Download links of the tables of one page: plain anchors to the export route. */
export function ExportLinks({ page, tables, query = '', lang = DEFAULT_LANG }: { page: string; tables: { slug: string; title: string }[]; query?: string; lang?: Lang }) {
  return (
    <p className="money-exports no-print" data-testid="export-links">
      <span>{translate(lang, 'pg.money.exportCsv')}</span>
      {tables.map((t) => (
        <a key={t.slug} className="ds-link" href={`/consola/export/${page}/${t.slug}${query}`} download>{tr(lang, t.title)}</a>
      ))}
    </p>
  )
}

/** Two columns per hour: bars and stands stacked, scaled to the busiest hour. The table below it carries the same numbers. */
export function HourBars({ rows, lang = DEFAULT_LANG }: { rows: HourRow[]; lang?: Lang }) {
  const max = Math.max(1, ...rows.map((r) => r.bars + r.stands))
  const every = rows.length > 12 ? 2 : 1
  return (
    <div role="img" aria-label={translate(lang, 'pg.money.hoursAria')}>
      <div className="money-bars">
        {rows.map((r) => (
          <div key={r.hour} className="money-bar" title={translate(lang, 'pg.money.barTitle', { label: r.label, bars: lei(r.bars, lang), stands: lei(r.stands, lang) })}>
            <div className="money-bar-b" style={{ height: `${(r.stands / max) * 100}%` }} />
            <div className="money-bar-a" style={{ height: `${(r.bars / max) * 100}%` }} />
          </div>
        ))}
      </div>
      <div className="money-bar-labels">
        {rows.map((r, i) => <span key={r.hour}>{i % every === 0 ? r.label.slice(0, 2) : ''}</span>)}
      </div>
    </div>
  )
}

export function Legend({ lang = DEFAULT_LANG }: { lang?: Lang }): ReactNode {
  return (
    <p className="money-legend">
      <span><span className="money-dot" data-k="a" />{translate(lang, 'pg.money.bars')}</span>
      <span><span className="money-dot" data-k="b" />{translate(lang, 'pg.money.stands')}</span>
    </p>
  )
}
