import { connection } from 'next/server'
import Link from 'next/link'
import { Suspense } from 'react'
import '../../../components/eu/eu.css'
import { LangSwitch } from '../../../components/lang-switch'
import { whenText } from '../../../components/evenimente/dates'
import { DefList, Notice } from '../../../components/ds/page'
import { eventOfLink } from '../../../domain/evenimente/link'
import { eventLanding } from '../../../domain/evenimente/landing'
import { departmentPath } from '../../../domain/departament/landing'
import { linkIdOf } from '../../../domain/acces/token'
import { formatDate, formatTime } from '../../../lib/i18n/lang'
import { getT } from '../../../lib/i18n/server'
import { pageTitle } from '../../../lib/i18n/titles'
import { currentRoleClaim } from '../../../lib/session'
import { readStore } from '../../../twin/request'

export async function generateMetadata() {
  return pageTitle('Postul meu în eveniment')
}

/** What somebody sees after entering through the invitation to a prepared event: the event and their own place in it. Nothing of the demo event is read. */
async function Content() {
  await connection() // the link may be stopped at any moment
  const { t, lang } = await getT()
  // the role the person entered with, even when this browser is also signed in with the password (the organiser testing a link)
  const claim = await currentRoleClaim()
  const linkId = claim ? linkIdOf(claim) : null
  const eventId = linkId ? eventOfLink(linkId) : null
  const view = claim && eventId ? eventLanding(await readStore(), eventId, claim, new Date()) : null
  if (!view) {
    return (
      <main className="eu-empty" data-testid="eu-event-none">
        <div className="ds-card eu-empty-card">
          <h1 className="ds-title eu-empty-title">{t('ev.landing.none.title')}</h1>
          <p className="ds-body">{t('ev.landing.none.body')}</p>
          <LangSwitch className="justify-self-center" />
        </div>
      </main>
    )
  }
  return (
    <main className="eu-empty" data-testid="eu-event">
      <div className="ds-card eu-empty-card grid gap-4 text-left">
        <h1 className="ds-title">{t('ev.landing.title', { name: view.event.name })}</h1>
        <p className="ds-body">{t('ev.landing.when', { when: whenText(t, lang, view.event), venue: view.event.venue })}</p>
        <DefList
          items={[
            { term: t('ev.landing.post'), value: `${view.post.title} (${view.post.id})` },
            { term: t('ev.landing.dept'), value: view.post.department ?? t('oam.none') },
            { term: t('ev.landing.place'), value: view.post.work_point || t('oam.none') },
            { term: t('ev.landing.boss'), value: view.post.reports_to },
            { term: t('ev.landing.resp'), value: view.post.responsibility },
          ]}
        />
        {view.expires_at && <p className="ds-subtitle">{t('ev.landing.until', { when: `${formatDate(lang, view.expires_at)}, ${formatTime(lang, view.expires_at)}` })}</p>}
        <Notice tone="neutral">{t('ev.landing.note')}</Notice>
        {view.post.department_id && (
          <Link className="ds-link" href={departmentPath(view.post.department_id)} data-testid="eu-event-home">
            {t('ev.landing.home')}
          </Link>
        )}
        <LangSwitch className="justify-self-center" />
      </div>
    </main>
  )
}

export default function EuEveniment() {
  return (
    <Suspense fallback={null}>
      <Content />
    </Suspense>
  )
}
