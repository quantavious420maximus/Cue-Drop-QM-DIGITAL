'use client'

import { useState, useTransition } from 'react'
import { Button } from '../../../components/ui/button'
import { useT } from '../../../lib/i18n/client'
import { field } from '../../../components/ui/field'
import { applyMoveAction, previewMoveAction, type MovePreview } from './actions'

/** „Mută” on one slot: asks for the new time, says in words what it touches, then „Aplică”. */
export function MoveSlot({ slotId, act, startsAt }: { slotId: string; act: string; startsAt: string }) {
  const { t } = useT()
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState(startsAt)
  const [preview, setPreview] = useState<MovePreview | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()

  if (!open) {
    return (
      <div>
        <Button variant="ghost" type="button" onClick={() => { setOpen(true); setDone(null) }} aria-label={t('lg.f.moveAria', { act })}>
          {t('lg.f.move')}
        </Button>
        {done && <p role="status" className="mt-2 text-xs text-ok-ink">{done}</p>}
      </div>
    )
  }

  const check = () =>
    start(async () => {
      setError(null)
      setPreview(await previewMoveAction(slotId, value))
    })
  const apply = () =>
    start(async () => {
      const r = await applyMoveAction(slotId, value)
      if ('error' in r) return setError(r.error)
      setOpen(false)
      setPreview(null)
      setDone(r.fans_notified === 0 ? t('lg.f.movedNone') : t('lg.f.moved', { n: r.fans_notified }))
    })

  const ready = preview !== null && 'sentence' in preview
  return (
    <div className="grid gap-2">
      <label className="grid gap-1 text-xs">
        <span className="text-ink-3">{t('lg.f.newStart')}</span>
        <input
          type="datetime-local"
          value={value}
          onChange={(e) => { setValue(e.target.value); setPreview(null); setError(null) }}
          className={field}
        />
      </label>
      {ready && (
        <p role="status" className="text-sm">
          {preview.sentence}
          {preview.fans > 0 ? ` ${t('lg.f.fans', { n: preview.fans })}` : ''}
        </p>
      )}
      {preview && 'error' in preview && <p className="text-sm text-scarlet-ink">{preview.error}</p>}
      {error && <p className="text-sm text-scarlet-ink">{error}</p>}
      <div className="flex gap-2">
        {ready ? (
          <Button type="button" onClick={apply} disabled={pending}>{t('lg.f.apply')}</Button>
        ) : (
          <Button type="button" onClick={check} disabled={pending || value === ''}>{t('jur.f.impact')}</Button>
        )}
        <Button variant="ghost" type="button" onClick={() => { setOpen(false); setPreview(null); setError(null) }}>{t('jur.f.cancel')}</Button>
      </div>
    </div>
  )
}
