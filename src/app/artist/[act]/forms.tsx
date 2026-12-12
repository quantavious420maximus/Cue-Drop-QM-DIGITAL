'use client'

import { useState, useTransition } from 'react'
import { Button } from '../../../components/ui/button'
import { Card } from '../../../components/ui/card'
import { field } from '../../../components/ui/field'
import { REPORT_REASONS } from '../../../domain/incident/types'
import { useT } from '../../../lib/i18n/client'
import { reportAction, type ReportState } from './actions'

const LABEL_CLASS = 'ds-subtitle grid gap-1'

/** The two things the artist can tell the organiser. „Nu mai pot ajunge” asks once more before it sends. */
export function ReportForms({ act, name }: { act: string; name: string }) {
  const { t } = useT()
  const [mode, setMode] = useState<'intarziere' | 'anulare'>('intarziere')
  const [minutes, setMinutes] = useState('30')
  const [reason, setReason] = useState<string>('transport')
  const [note, setNote] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [state, setState] = useState<ReportState | null>(null)
  const [pending, start] = useTransition()

  const send = () =>
    start(async () => {
      setState(await reportAction(act, mode, mode === 'intarziere' ? Number(minutes) : null, mode === 'anulare' ? reason : null, note))
      setConfirming(false)
    })

  return (
    <Card aria-labelledby="anunta">
      <h2 id="anunta" className="ds-section-title">{t('ar.form.title')}</h2>
      <div role="group" aria-label={t('ar.form.what')} className="mt-3 flex gap-2">
        <Button type="button" variant="ghost" aria-pressed={mode === 'intarziere'} onClick={() => { setMode('intarziere'); setConfirming(false) }}>{t('ar.form.late')}</Button>
        <Button type="button" variant="ghost" aria-pressed={mode === 'anulare'} onClick={() => { setMode('anulare'); setConfirming(false) }}>{t('ar.form.cancel')}</Button>
      </div>

      <div className="mt-4 grid gap-3">
        {mode === 'intarziere' ? (
          <label className={LABEL_CLASS}>
            <span>{t('ar.form.minutes')}</span>
            <input type="number" min={5} max={360} step={5} value={minutes} onChange={(e) => setMinutes(e.target.value)} className={field} />
          </label>
        ) : (
          <label className={LABEL_CLASS}>
            <span>{t('ar.form.reason')}</span>
            <select value={reason} onChange={(e) => setReason(e.target.value)} className={field}>
              {REPORT_REASONS.map((r) => (
                <option key={r} value={r}>{t(`ar.reason.${r}`)[0].toUpperCase() + t(`ar.reason.${r}`).slice(1)}</option>
              ))}
            </select>
          </label>
        )}
        <label className={LABEL_CLASS}>
          <span>{t('ar.form.note')}</span>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} rows={2} className={field} />
        </label>

        {mode === 'anulare' && confirming ? (
          <div className="grid gap-2 rounded-card border border-scarlet p-3">
            <p className="text-sm">{t('ar.form.sure', { name })}</p>
            <div className="flex gap-2">
              <Button type="button" variant="danger" disabled={pending} onClick={send}>{t('ar.form.yes')}</Button>
              <Button type="button" variant="ghost" onClick={() => setConfirming(false)}>{t('ar.form.no')}</Button>
            </div>
          </div>
        ) : (
          <div>
            <Button type="button" disabled={pending || (mode === 'intarziere' && minutes === '')} onClick={() => (mode === 'anulare' ? setConfirming(true) : send())}>
              {mode === 'anulare' ? t('ar.form.next') : t('ar.form.send')}
            </Button>
          </div>
        )}
        {state && 'error' in state && <p role="alert" className="ds-subtitle !text-scarlet-ink">{state.error}</p>}
        {state && 'done' in state && <p role="status" className="ds-subtitle !text-ok-ink">{state.done}</p>}
      </div>
    </Card>
  )
}
