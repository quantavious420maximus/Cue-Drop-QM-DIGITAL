'use client'

import { useState, useTransition } from 'react'
import { addPersonAction } from '../../app/consola/oameni/actions'
import { errorKey } from '../../lib/i18n/dict/oameni'
import { useT } from '../../lib/i18n/client'
import { Button } from '../ui/button'
import { field } from '../ui/field'

/** One person by hand. The same checks as a row of a file; what refuses it is told in the language of the page. */
export function AddPerson({ listId, eventId = null }: { listId: string; eventId?: string | null }) {
  const { t } = useT()
  const [pending, start] = useTransition()
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const submit = (form: HTMLFormElement) => {
    const data = new FormData(form)
    const value = (k: string) => String(data.get(k) ?? '')
    start(async () => {
      const r = await addPersonAction({ name: value('name'), email: value('email'), phone: value('phone'), firm: value('firm'), post: value('post') }, eventId)
      if (r.ok) {
        form.reset()
        setMessage({ ok: true, text: t('oam.add.done', { name: r.name }) })
      } else setMessage({ ok: false, text: r.codes.map((c) => t(errorKey(c))).join(' ') })
    })
  }
  return (
    <form
      className="grid gap-3"
      aria-label={t('oam.add.title')}
      onSubmit={(e) => {
        e.preventDefault()
        submit(e.currentTarget)
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1">
          <span className="ds-subtitle">{t('oam.add.name')}</span>
          <input name="name" required maxLength={80} className={field} autoComplete="off" />
        </label>
        <label className="grid gap-1">
          <span className="ds-subtitle">{t('oam.add.email')}</span>
          <input name="email" type="email" maxLength={120} className={field} autoComplete="off" />
        </label>
        <label className="grid gap-1">
          <span className="ds-subtitle">{t('oam.add.phone')}</span>
          <input name="phone" type="tel" maxLength={30} className={field} autoComplete="off" />
        </label>
        <label className="grid gap-1">
          <span className="ds-subtitle">{t('oam.add.firm')}</span>
          <input name="firm" maxLength={80} className={field} autoComplete="off" />
        </label>
        <label className="grid gap-1 sm:col-span-2">
          <span className="ds-subtitle">{t('oam.add.post')}</span>
          <input name="post" list={listId} maxLength={120} className={field} autoComplete="off" placeholder={t('oam.a.post.ph')} />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? t('oam.a.working') : t('oam.add.submit')}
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
