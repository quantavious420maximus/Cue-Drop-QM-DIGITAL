'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { saveSettingsAction } from '../../app/consola/studio/fani/actions'
import type { StudioSettings, TemplateId } from '../../domain/fanstudio/types'
import { useT } from '../../lib/i18n/client'

const FAN_TEMPLATES: TemplateId[] = ['montaj-ritm', 'clip-campanie', 'vertical']

export function SettingsForm({ settings }: { settings: StudioSettings }) {
  const { t } = useT()
  const router = useRouter()
  const [quota, setQuota] = useState(String(settings.dailyQuota))
  const [on, setOn] = useState<TemplateId[]>(settings.fanTemplates)
  const [note, setNote] = useState<string | null>(null)
  const [pending, start] = useTransition()
  return (
    <form
      className="fs-fields"
      data-testid="fs-settings"
      onSubmit={(e) => {
        e.preventDefault()
        start(async () => {
          const r = await saveSettingsAction(Number(quota), on)
          setNote(r.ok ? t('fs.set.saved') : r.message)
          if (r.ok) router.refresh()
        })
      }}
    >
      <label className="fs-fields">
        <span className="ds-eyebrow">{t('fs.set.quota')}</span>
        <input className="ds-field" inputMode="numeric" value={quota} onChange={(e) => setQuota(e.target.value.replace(/\D/g, '').slice(0, 3))} data-testid="fs-set-quota" />
      </label>
      <fieldset className="fs-fields">
        <legend className="ds-eyebrow">{t('fs.set.templates')}</legend>
        {FAN_TEMPLATES.map((id) => (
          <label key={id} className="ds-subtitle">
            <input type="checkbox" checked={on.includes(id)} onChange={(e) => setOn((cur) => (e.target.checked ? [...cur, id] : cur.filter((x) => x !== id)))} /> {t(`fs.tpl.${id}`)}
          </label>
        ))}
      </fieldset>
      <button type="submit" className="ds-btn" data-variant="primary" data-size="md" disabled={pending}>
        {t('fs.set.save')}
      </button>
      {note && (
        <p className="ds-subtitle" role="status">
          {note}
        </p>
      )}
    </form>
  )
}
