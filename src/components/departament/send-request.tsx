'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useT } from '../../lib/i18n/client'
import { handOver } from '../../lib/mesaje-client'
import { Button } from '../ds/button'
import { field } from '../ui/field'

/** A request to another department: a handoff written as the post of this session (or, for the organiser, as the head of this department). The reply says why when it is refused. */
export function SendRequest({ fromPostId, departments, defaultDue }: { fromPostId: string; departments: { id: string; name: string }[]; defaultDue: string }) {
  const { t } = useT()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const submit = async (form: HTMLFormElement) => {
    const data = new FormData(form)
    const value = (k: string) => String(data.get(k) ?? '')
    setBusy(true)
    setMessage(null)
    // the wall clock of the festival is kept as it is written, like the terms of the messages
    const r = await handOver({ fromPostId, toDepartmentId: value('to'), subject: value('subject'), detail: value('detail'), due: `${value('due')}:00.000Z` })
    setBusy(false)
    if (!r.ok) return setMessage({ ok: false, text: r.error ?? t('dep.req.failed') })
    form.reset()
    setMessage({ ok: true, text: t('dep.send.done') })
    router.refresh()
  }
  return (
    <form
      className="grid gap-3"
      aria-label={t('dep.send.title')}
      onSubmit={(e) => {
        e.preventDefault()
        void submit(e.currentTarget)
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1">
          <span className="ds-subtitle">{t('dep.send.to')}</span>
          <select name="to" required className={field} defaultValue="">
            <option value="" disabled>
              {t('dep.send.pick')}
            </option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1">
          <span className="ds-subtitle">{t('dep.send.due')}</span>
          <input name="due" type="datetime-local" required defaultValue={defaultDue} className={field} />
        </label>
        <label className="grid gap-1 sm:col-span-2">
          <span className="ds-subtitle">{t('dep.send.subject')}</span>
          <input name="subject" required maxLength={140} className={field} autoComplete="off" placeholder={t('dep.send.subject.ph')} />
        </label>
        <label className="grid gap-1 sm:col-span-2">
          <span className="ds-subtitle">{t('dep.send.detail')}</span>
          <textarea name="detail" rows={2} maxLength={1000} className={field} />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={busy}>
          {busy ? t('dep.send.sending') : t('dep.send.submit')}
        </Button>
        {message && (
          <p role="status" className={message.ok ? 'text-ok-ink' : 'text-scarlet-ink'}>
            {message.text}
          </p>
        )}
      </div>
    </form>
  )
}
