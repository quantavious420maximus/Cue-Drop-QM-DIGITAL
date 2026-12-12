import type { HTMLAttributes } from 'react'

export type BadgeTone = 'neutral' | 'brand' | 'ok' | 'warn' | 'scarlet' | 'live'

/** A small label. `scarlet` and `live` are for urgency only. */
export function Badge({ tone = 'neutral', pill, className = '', ...rest }: HTMLAttributes<HTMLSpanElement> & { tone?: BadgeTone; pill?: boolean }) {
  return <span {...rest} className={`ds-badge ${className}`} data-tone={tone} data-shape={pill ? 'pill' : undefined} />
}
