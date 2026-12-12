import type { ReactNode } from 'react'
import { CardIllustration, type CardArt } from './card-art'
import { EmptyValue, isEmptyValue } from './kpi-tile'

export interface Metric {
  label: string
  value: ReactNode
  art?: CardArt
  text?: boolean
}

/** Keep long amounts clear of the artwork, even when currency format changes with the locale. */
export function MetricBody({ art, label, value, text }: Metric) {
  const wide = text || (typeof value === 'string' && (value.length > 5 || /\s/.test(value)))
  return <>
    {art && <span className="orbit-visual" aria-hidden="true"><CardIllustration art={art} /></span>}
    <p className="ds-eyebrow">{label}</p>
    {isEmptyValue(value) ? <EmptyValue className="ds-stat-value" /> :
      <p className="ds-stat-value" data-wide={wide || undefined} data-text={text ? '' : undefined}>{value}</p>}
  </>
}
