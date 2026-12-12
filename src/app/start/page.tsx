import { connection } from 'next/server'
import Link from 'next/link'
import { cookies } from 'next/headers'
import { Suspense } from 'react'
import { ButtonLink } from '../../components/ds/button'
import { Intro, Page, PageHeader } from '../../components/ds/page'
import { Fold, MoreOptions } from '../../components/ds/calm'
import { PageSkeleton } from '../../components/ds/skeleton'
import { TourStartButton } from '../../components/tour/tour'
import { Panel } from '../../components/ds/panel'
import { AUTO_SECONDS, STEPS } from '../../domain/tour/steps'
import { LangProvider } from '../../lib/i18n/client'
import { getT } from '../../lib/i18n/server'
import { pageTitle } from '../../lib/i18n/titles'
import { currentAccess } from '../../lib/session'
import { START_COOKIE, START_FIRST } from '../../lib/start'
import { ResetPanel } from '../reset-panel'
import { setStartSkipAction } from './actions'

export async function generateMetadata() {
  return pageTitle('Start')
}

const REAL = ['start.real.1', 'start.real.2', 'start.real.3', 'start.real.4'] as const
const MODEL = ['start.model.1', 'start.model.2', 'start.model.3', 'start.model.4'] as const
const DEMO = ['start.demo.1', 'start.demo.2', 'start.demo.3', 'start.demo.4', 'start.demo.5'] as const

/** The seven screens that show the product best, each with what it shows. The first of every part of the tour comes with them. */
const LINKS = [
  { id: 'shop', href: '/magazin' },
  { id: 'event', href: '/consola/evenimente/nou' },
  { id: 'gate', href: '/consola/poarta' },
  { id: 'control', href: '/control?ecran=complet' },
  { id: 'montage', href: '/consola/studio/jackpot/montaj' },
  { id: 'bucla', href: '/consola/bucla' },
  { id: 'frontrow', href: '/consola/frontrow' },
] as const

async function Content() {
  await connection()
  const { t, lang } = await getT()
  const startFirst = (await cookies()).get(START_COOKIE)?.value === START_FIRST
  // the pitch remote is the owner's alone: nobody else is shown a link that would answer 403
  const owner = (await currentAccess())?.kind === 'owner'
  const minutes = Math.max(1, Math.round((STEPS.length * AUTO_SECONDS) / 60))
  const list = (keys: readonly (typeof REAL)[number][] | readonly (typeof MODEL)[number][] | readonly (typeof DEMO)[number][]) => (
    <ul className="grid list-disc gap-1.5 pl-4">
      {keys.map((k) => (
        <li key={k}>{t(k)}</li>
      ))}
    </ul>
  )
  return (
    <LangProvider lang={lang}>
      <div data-testid="start" className="grid grid-cols-[minmax(0,1fr)] gap-3">
        {/* what the product is, in one sentence; the rest of the words wait under one quiet line */}
        <section data-testid="start-intro">
          <Intro text={t('start.p1')} more={t('calm.about')}>
            <p>{t('start.p2')}</p>
            <p>{t('start.p3')}</p>
            <p>{t('start.tour.title')}: {t('start.tour.text', { n: STEPS.length, min: minutes })}</p>
          </Intro>
        </section>

        {/* the two or three ways in: the presentation (the one main action of the page), Event Control, the remote */}
        <div className="ds-ways" data-testid="start-ways">
          <section className="ds-card ds-way" data-main="" aria-labelledby="start-way-tour">
            <div className="ds-way-text">
              <h2 id="start-way-tour" className="ds-way-title">{t('calm.start.tour.title')}</h2>
              <p className="ds-way-sub">{t('calm.start.tour.sub', { n: STEPS.length, min: minutes })}</p>
            </div>
            <div className="ds-way-act"><TourStartButton primary /></div>
          </section>
          <section className="ds-card ds-way" aria-labelledby="start-way-control">
            <div className="ds-way-text">
              <h2 id="start-way-control" className="ds-way-title">Event Control</h2>
              <p className="ds-way-sub">{t('calm.start.control.sub')}</p>
            </div>
            <div className="ds-way-act"><ButtonLink href="/control" variant="secondary" data-testid="start-control">{t('calm.start.control.open')}</ButtonLink></div>
          </section>
          {owner && (
            <section className="ds-card ds-way" aria-labelledby="start-way-pitch" data-testid="start-pitch">
              <div className="ds-way-text">
                <h2 id="start-way-pitch" className="ds-way-title">{t('pz.entry.title')}</h2>
                <p className="ds-way-sub">{t('pz.entry.text')}</p>
              </div>
              <div className="ds-way-act">
                <ButtonLink href="/telecomanda/live" prefetch={false} data-testid="start-live">Începe prezentarea</ButtonLink>
                <ButtonLink href="/telecomanda" prefetch={false} variant="secondary" data-testid="start-remote">{t('pz.remote.title')}</ButtonLink>
                <Link href="/prezentare/ecran" prefetch={false} className="ds-link text-sm" data-testid="start-stage">{t('pz.stage.title')}</Link>
              </div>
            </section>
          )}
        </div>

        {/* the seven screens, one quiet row of names: what each shows is said on hover and to a screen reader */}
        <Panel titleId="start-links" title={t('start.links.title')} data-testid="start-links">
          <ul className="ds-quietlinks">
            {LINKS.map((l) => (
              <li key={l.id}>
                <Link className="ds-linktab" href={l.href} title={t(`start.l.${l.id}.d`)} data-testid={`start-link-${l.id}`}>{t(`start.l.${l.id}`)}</Link>
              </li>
            ))}
          </ul>
        </Panel>

        <Fold titleId="real-model-demo" title={t('start.table.title')} data-testid="start-table">
          <p className="ds-panel-sub mb-3">{t('start.table.note')}</p>
          <div className="grid gap-2 md:grid-cols-3">
            {([['real', 'start.col.real', REAL], ['model', 'start.col.model', MODEL], ['demo', 'start.col.demo', DEMO]] as const).map(([col, title, keys]) => (
              <div key={col} className="ds-tile gap-2" data-col={col}>
                <h3 className="ds-title">{t(title)}</h3>
                <div className="ds-subtitle">{list(keys)}</div>
              </div>
            ))}
          </div>
        </Fold>

        {/* the reset stays in view but quiet (two confirmations stand behind it); the choice about the first page waits under one line */}
        <section className="ds-card ds-panel" data-testid="start-reset" aria-labelledby="start-reset-title">
          <div className="ds-quietrow">
            <div className="ds-quietrow-text">
              <h2 id="start-reset-title" className="ds-title">{t('start.reset.title')}</h2>
              <p className="ds-panel-sub">{t('start.reset.text')}</p>
            </div>
            <ResetPanel />
          </div>
          <MoreOptions label={t('calm.more')} className="mt-3" data-testid="start-skip">
            <form action={setStartSkipAction} className="ds-quietrow">
              <p className="ds-panel-sub ds-quietrow-text">{t('start.skip.title')}: {t(startFirst ? 'start.skip.off' : 'start.skip.on')}</p>
              <input type="hidden" name="first" value={startFirst ? 'nu' : 'da'} />
              <button type="submit" className="ds-btn" data-variant="secondary" data-size="sm">{t(startFirst ? 'start.skip.btnOn' : 'start.skip.btnOff')}</button>
            </form>
          </MoreOptions>
        </section>
      </div>
    </LangProvider>
  )
}

export default async function StartPage() {
  const { t } = await getT()
  return (
    <Page width="page" className="ds-tpage">
      <PageHeader title={t('start.title')} />
      <Suspense fallback={<PageSkeleton />}>
        <Content />
      </Suspense>
    </Page>
  )
}
