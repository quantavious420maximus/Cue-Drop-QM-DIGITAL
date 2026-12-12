import type { ReactNode } from 'react'

/** A short hint under a hover or a keyboard focus, after a beat. The child keeps its own accessible name. */
export function Tooltip({ tip, children, className = '' }: { tip: string; children: ReactNode; className?: string }) {
  return <span className={`ds-tip inline-flex ${className}`} data-tip={tip}>{children}</span>
}
