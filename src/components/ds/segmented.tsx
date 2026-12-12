'use client'

import type { ReactNode } from 'react'

export interface SegmentOption<T extends string> {
  id: T
  label: ReactNode
  /** Extra attributes for the button, for tests and ids. */
  props?: Record<string, string>
}

interface Common<T extends string> {
  options: SegmentOption<T>[]
  value: T
  onChange(next: T): void
  label: string
  className?: string
  disabled?: boolean
  /** `warn`: the chosen segment is amber (the simulation is on). */
  tone?: 'warn'
}

/** A segmented control with a thumb that slides to the choice. */
export function Segmented<T extends string>({ options, value, onChange, label, className = '', disabled, tone }: Common<T>) {
  const i = Math.max(0, options.findIndex((o) => o.id === value))
  return (
    <div role="radiogroup" aria-label={label} className={`ds-seg ${className}`} data-tone={tone} style={{ ['--n' as string]: options.length, ['--i' as string]: i }}>
      <span className="ds-seg-thumb" aria-hidden="true" />
      {options.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={o.id === value} disabled={disabled} className="ds-seg-item" onClick={() => onChange(o.id)} {...o.props}>{o.label}</button>
      ))}
    </div>
  )
}

/** The same control as a tab list: the caller renders the panels (and keeps the ids its tests know). */
export function Tabs<T extends string>({ options, value, onChange, label, className = '', idOf }: Common<T> & { idOf?(id: T): { tab: string; panel: string } }) {
  const i = Math.max(0, options.findIndex((o) => o.id === value))
  // the arrows choose the neighbour and take the focus along (only the chosen tab is in the tab order); Home and End reach the ends
  const go = (n: number, list: HTMLElement | null) => {
    const k = (n + options.length) % options.length
    onChange(options[k].id)
    list?.querySelectorAll<HTMLElement>('[role="tab"]')[k]?.focus()
  }
  return (
    <div role="tablist" aria-label={label} className={`ds-seg ${className}`} style={{ ['--n' as string]: options.length, ['--i' as string]: i }}>
      <span className="ds-seg-thumb" aria-hidden="true" />
      {options.map((o, k) => (
        <button
          key={o.id}
          type="button"
          role="tab"
          id={idOf?.(o.id).tab}
          aria-controls={idOf?.(o.id).panel}
          aria-selected={o.id === value}
          tabIndex={o.id === value ? 0 : -1}
          className="ds-seg-item"
          onClick={() => onChange(o.id)}
          onKeyDown={(e) => {
            const move = e.key === 'ArrowRight' ? k + 1 : e.key === 'ArrowLeft' ? k - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? options.length - 1 : null
            if (move === null) return
            e.preventDefault()
            go(move, e.currentTarget.parentElement)
          }}
          {...o.props}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
