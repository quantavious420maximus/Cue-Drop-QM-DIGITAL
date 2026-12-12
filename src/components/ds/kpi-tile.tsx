import type { ReactNode } from 'react'

/** A value that is not there yet: „n/a” or a lone dash. */
export const isEmptyValue = (value: ReactNode): boolean => typeof value === 'string' && ['n/a', '-', ''].includes(value.trim())

/** What a tile shows instead of a number it does not have: a quiet dash (and „n/a” for a screen reader), not a bold placeholder. */
export function EmptyValue({ className }: { className: string }) {
  return (
    <p className={className} data-empty="">
      <span aria-hidden="true">-</span>
      <span className="sr-only">n/a</span>
    </p>
  )
}

/** One number: a label (the title level, small), the value, and one line of detail. Three levels, nothing more. */
export function KpiTile({ label, value, detail, index = 0, text, hint }: { label: string; value: ReactNode; detail?: string; index?: number; /** The value is words, not a number: set it smaller. */ text?: boolean; /** The detail line waits for a pointer or the keyboard focus: the tile shows the number and its label, nothing more. */ hint?: boolean }) {
  return (
    <div className="ds-card ds-kpi ds-rise" style={{ ['--i' as string]: index }} data-hint={hint && detail ? '' : undefined} tabIndex={hint && detail ? 0 : undefined}>
      <p className="ds-eyebrow">{label}</p>
      {isEmptyValue(value) ? <EmptyValue className="ds-kpi-value" /> : <p className={`ds-kpi-value counter-value ${text ? '' : 'truncate'}`} data-text={text ? 'true' : undefined}>{value}</p>}
      {detail && <p className="ds-body ds-kpi-detail">{detail}</p>}
    </div>
  )
}
