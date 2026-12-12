'use client'

import { useActionState, useState, useTransition } from 'react'
import { Button } from '../../../components/ui/button'
import { MoreOptions } from '../../../components/ds/calm'
import { useT } from '../../../lib/i18n/client'
import { applyChangeAction, previewChangeAction, uploadDocumentAction, type PreviewState, type UploadState } from './actions'

const field = 'ds-field'

export function UploadForm() {
  const { t } = useT()
  const [state, action, pending] = useActionState<UploadState, FormData>(uploadDocumentAction, null)
  return (
    <form action={action} className="grid gap-3">
      <label className="grid gap-1 text-sm">
        <span className="text-ink-3">{t('jur.f.name')}</span>
        <input name="name" required className={field} placeholder={t('jur.f.name.ph')} />
      </label>
      <label className="grid gap-1 text-sm">
        <span className="text-ink-3">{t('jur.f.text')}</span>
        <textarea name="text" required rows={7} className={field} placeholder={t('jur.f.text.ph')} />
      </label>
      <MoreOptions label={t('calm.more')}>
        <label className="grid gap-1 text-sm sm:max-w-xs">
          <span className="text-ink-3">{t('jur.f.dataset')}</span>
          <select name="dataset" defaultValue="inventat" className={field}>
            <option value="inventat">{t('jur.f.ds.fake')}</option>
            <option value="real">{t('jur.f.ds.real')}</option>
          </select>
        </label>
      </MoreOptions>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? t('jur.f.submitting') : t('jur.f.submit')}
        </Button>
        {state && (
          <p role="status" className={`text-sm ${state.tone === 'ok' ? 'text-ok-ink' : 'text-scarlet-ink'}`}>
            {state.message}
          </p>
        )}
      </div>
    </form>
  )
}

export function ChangeValue({ ruleId, current }: { ruleId: string; current: string }) {
  const { t } = useT()
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState(current)
  const [preview, setPreview] = useState<PreviewState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()

  if (!open) {
    return (
      <Button variant="ghost" type="button" onClick={() => setOpen(true)}>
        {t('jur.f.change')}
      </Button>
    )
  }

  const check = () =>
    start(async () => {
      setError(null)
      setPreview(await previewChangeAction(ruleId, value))
    })
  const apply = () =>
    start(async () => {
      const r = await applyChangeAction(ruleId, value)
      if (r.error) return setError(r.error)
      setOpen(false)
      setPreview(null)
    })

  return (
    <div className="grid gap-2">
      <input
        aria-label={t('jur.f.newValue')}
        value={value}
        onChange={(e) => {
          setValue(e.target.value)
          setPreview(null)
        }}
        className={field}
      />
      {preview && 'tickets' in preview && (
        <p role="status" className="text-sm">
          {t('jur.f.touches', { tickets: preview.tickets, orders: preview.orders })}
          {preview.tickets === 0 ? t('jur.f.noTickets') : ''}.
        </p>
      )}
      {preview && 'error' in preview && <p className="text-sm text-scarlet-ink">{preview.error}</p>}
      {error && <p className="text-sm text-scarlet-ink">{error}</p>}
      <div className="flex gap-2">
        {preview && 'tickets' in preview ? (
          <Button type="button" onClick={apply} disabled={pending}>
            {t('jur.f.apply')}
          </Button>
        ) : (
          <Button type="button" onClick={check} disabled={pending}>
            {t('jur.f.impact')}
          </Button>
        )}
        <Button variant="ghost" type="button" onClick={() => { setOpen(false); setPreview(null) }}>
          {t('jur.f.cancel')}
        </Button>
      </div>
    </div>
  )
}
