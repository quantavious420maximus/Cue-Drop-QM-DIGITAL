'use client'

import { useT } from '../../lib/i18n/client'

/** A loading placeholder in the shape of a row. */
export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`ds-skeleton ${className}`} aria-busy="true" />
}

/** The fallback of a page that waits for its data: a few rows, announced once as „Se încarcă” (or „Loading”). */
export function PageSkeleton({ rows = 3 }: { rows?: number }) {
  const { t } = useT()
  return (
    <div role="status" aria-label={t('ui.loading')} className="grid gap-3">
      {Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="!h-16 !rounded-[var(--ds-r-card)]" />)}
    </div>
  )
}
