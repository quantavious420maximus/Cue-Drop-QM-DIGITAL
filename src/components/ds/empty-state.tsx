import type { ReactNode } from 'react'

/** Nothing here yet: a title level, an optional subtitle and an optional action. */
export function EmptyState({ title, subtitle, action }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="ds-empty">
      <p className="ds-title">{title}</p>
      {subtitle && <p className="ds-subtitle max-w-[28ch]">{subtitle}</p>}
      {action && <div className="mt-1">{action}</div>}
    </div>
  )
}
