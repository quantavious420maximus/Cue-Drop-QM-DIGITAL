'use client'

import { ButtonLink } from '../ui/button'
import { Card } from '../ui/card'
import { noticeOf } from '../../lib/launch-notice'
import { useT } from '../../lib/i18n/client'

/** The three things the launch can ask of a shopper. Calm wording, never an accusation. */
export function LaunchNotice({ errors }: { errors: Record<string, string> }) {
  const { t } = useT()
  const notice = noticeOf(errors)
  if (!notice || notice.kind === 'verification') return null
  if (notice.kind === 'queue') {
    return (
      <Card role="alert" className="border-warn">
        <p className="font-semibold">{t('cf.ln.queue.title')}</p>
        <p className="mt-1 text-sm text-ink-3">{notice.message}</p>
        <div className="mt-3"><ButtonLink href="/lansare">{t('cf.ln.queue.go')}</ButtonLink></div>
      </Card>
    )
  }
  return (
    <Card role="status" className="border-warn">
      <p className="font-semibold">{t('cf.ln.slow.title')}</p>
      <p className="mt-1 text-sm text-ink-3">{t('cf.ln.slow.text')}</p>
      <div className="mt-3"><ButtonLink href="/lansare" variant="ghost">{t('cf.ln.slow.go')}</ButtonLink></div>
    </Card>
  )
}
