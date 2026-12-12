'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { RequestMove } from '../../domain/departament/requests'
import { useT } from '../../lib/i18n/client'
import { stepHandoff } from '../../lib/mesaje-client'
import { Button } from '../ds/button'
import { field } from '../ui/field'

const LABEL = { primeste: 'dep.req.accept', inchide: 'dep.req.done', refuza: 'dep.req.refuse' } as const

/** The moves of the head of the receiving department on one request: accept, mark done, refuse with a reason. Each is one GraphQL write the matrix checks; the page then reloads. */
export function RequestMoves({ id, moves, actAs }: { id: string; moves: RequestMove[]; actAs: string }) {
  const { t } = useT()
  const router = useRouter()
  const [refusing, setRefusing] = useState(false)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const run = async (step: RequestMove, why?: string) => {
    setBusy(true)
    setError(null)
    const r = await stepHandoff(id, step, actAs, why)
    setBusy(false)
    if (!r.ok) return setError(r.error ?? t('dep.req.failed'))
    setRefusing(false)
    setReason('')
    router.refresh()
  }
  return (
    <div className="grid gap-2" data-testid="request-moves">
      <div className="flex flex-wrap gap-2">
        {moves.map((m) => (
          <Button key={m} size="sm" variant={m === 'refuza' ? 'secondary' : 'primary'} disabled={busy} onClick={() => (m === 'refuza' ? setRefusing(true) : void run(m))} data-move={m}>
            {t(LABEL[m])}
          </Button>
        ))}
      </div>
      {refusing && (
        <div className="grid gap-2">
          <label className="grid gap-1">
            <span className="ds-subtitle">{t('dep.req.refuse.reason')}</span>
            <textarea className={field} rows={2} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} data-testid="refuse-reason" />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" disabled={busy || reason.trim() === ''} onClick={() => void run('refuza', reason)} data-testid="refuse-send">
              {t('dep.req.refuse.send')}
            </Button>
            <Button size="sm" variant="quiet" disabled={busy} onClick={() => setRefusing(false)}>
              {t('dep.req.cancel')}
            </Button>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="ds-body text-scarlet-ink">
          {error}
        </p>
      )}
    </div>
  )
}
