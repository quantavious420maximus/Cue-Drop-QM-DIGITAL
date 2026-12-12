'use client'

import { useT } from '../../lib/i18n/client'
import type { Notification } from '../../domain/logistica/types'
import { Button } from '../ui/button'
import { Card } from '../ui/card'

/** Unread schedule changes on „Biletul meu”, at the top. Each one has „Am înțeles”. Nothing is shown when there are none. */
export function NoticeCards({ notices, action }: { notices: Pick<Notification, 'id' | 'text'>[]; action: (formData: FormData) => void | Promise<void> }) {
  const { t } = useT()
  if (notices.length === 0) return null
  return (
    <section aria-label={t('tk.notice.aria')} className="grid gap-3">
      {notices.map((n) => (
        <Card key={n.id} role="status" className="border-warn">
          <p className="text-xs font-semibold uppercase tracking-wide text-warn-ink">{t('tk.notice.label')}</p>
          <p className="mt-2 text-sm">{n.text}</p>
          <form action={action} className="mt-3">
            <input type="hidden" name="id" value={n.id} />
            <Button type="submit" variant="ghost">{t('tk.notice.ok')}</Button>
          </form>
        </Card>
      ))}
    </section>
  )
}
