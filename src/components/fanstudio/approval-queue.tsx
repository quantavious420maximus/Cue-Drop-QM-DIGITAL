'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { reviewAction } from '../../app/consola/studio/fani/actions'
import type { GalleryRow } from '../../domain/fanstudio/views'
import { useT } from '../../lib/i18n/client'
import { Gallery } from './gallery'

function Decide({ id }: { id: string }) {
  const { t } = useT()
  const router = useRouter()
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const go = (decision: 'aproba' | 'respinge') =>
    start(async () => {
      const r = await reviewAction(id, decision, reason)
      if (r.ok) router.refresh()
      else setError(r.message)
    })
  return (
    <div className="fs-fields" data-testid="fs-decide">
      <button type="button" className="ds-btn" data-variant="primary" data-size="sm" disabled={pending} onClick={() => go('aproba')} data-testid="fs-approve">
        {t('fs.q.approve')}
      </button>
      <input className="ds-field" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('fs.q.reason')} aria-label={t('fs.q.reason')} data-testid="fs-reason" />
      <button type="button" className="ds-btn" data-variant="secondary" data-size="sm" disabled={pending} onClick={() => go('respinge')} data-testid="fs-reject">
        {t('fs.q.reject')}
      </button>
      {error && (
        <p className="ds-subtitle" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

/** The clips fans sent, waiting for the team: watch, then approve or reject with a reason. */
export function ApprovalQueue({ rows, previews }: { rows: GalleryRow[]; previews: boolean }) {
  return <Gallery teamView items={rows.map((r) => ({ id: r.id, templateId: r.templateId, status: r.status, reason: r.reason, aiLabel: r.aiLabel, downloadHref: r.downloadHref, who: r.who, ...(previews ? { previewUrl: r.downloadHref } : {}), action: r.status === 'asteapta' ? <Decide id={r.id} /> : undefined }))} />
}
