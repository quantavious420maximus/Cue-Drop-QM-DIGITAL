'use client'

import { useState } from 'react'
import type { HandoffStep } from '../../domain/mesaje/handoffs'
import type { HandoffRow } from '../../domain/mesaje/views'
import { stepHandoff } from '../../lib/mesaje-client'
import { Button } from '../ui/button'
import { field } from '../ui/field'
import { useT } from '../../lib/i18n/client'

/** `26.11 18:00`: the term as the wall clock writes it (UTC fields, like everywhere in the app). */
export const dueText = (iso: string): string => `${iso.slice(8, 10)}.${iso.slice(5, 7)} ${iso.slice(11, 16)}`

/** The steps a session may take on a handoff (only the recipient has any), with a reason for a refusal. */
export function HandoffSteps({ row, onDone }: { row: HandoffRow; onDone(): void }) {
  const { t } = useT()
  const [refusing, setRefusing] = useState(false)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  if (row.steps.length === 0 || !row.act_as) return null
  const act = row.act_as
  const run = async (step: HandoffStep, why?: string) => {
    setBusy(true)
    setError(null)
    const r = await stepHandoff(row.id, step, act, why)
    setBusy(false)
    if (!r.ok) return setError(r.error)
    setRefusing(false)
    setReason('')
    onDone()
  }
  return (
    <div className="mt-2" data-testid="handoff-steps">
      <div className="flex flex-wrap gap-1.5">
        {row.steps.map((s) => (
          <Button key={s} variant={s === 'refuza' ? 'ghost' : 'primary'} className="!px-3 !py-1 text-xs" disabled={busy} onClick={() => (s === 'refuza' ? setRefusing(true) : void run(s))}>
            {t(`ctl.msg.step.${s}`)}
          </Button>
        ))}
      </div>
      {refusing && (
        <div className="mt-2 grid gap-1.5">
          <label className="text-xs text-ink-3" htmlFor={`why-${row.id}`}>{t('ctl.msg.refuseReason')}</label>
          <textarea id={`why-${row.id}`} className={field} rows={2} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
          <div className="flex gap-1.5">
            <Button className="!px-3 !py-1 text-xs" disabled={busy || reason.trim() === ''} onClick={() => void run('refuza', reason)}>{t('ctl.msg.sendRefusal')}</Button>
            <Button variant="ghost" className="!px-3 !py-1 text-xs" disabled={busy} onClick={() => setRefusing(false)}>{t('ctl.back')}</Button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="mt-1 text-xs text-scarlet-ink">{error}</p>}
    </div>
  )
}
