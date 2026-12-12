import type { HTMLAttributes } from 'react'

/** A white card with a hairline and a low shadow (ds.css .ui-card shares its rules with .ds-card); padded, since pages put text straight in it. */
export function Card({ className = '', ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} className={`ds-card ui-card p-5 ${className}`} />
}
