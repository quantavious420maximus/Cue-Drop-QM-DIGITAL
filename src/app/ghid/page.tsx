import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { ButtonLink } from '../../components/ds/button'
import { How, Page, PageHeader } from '../../components/ds/page'
import { Card } from '../../components/ui/card'
import { guideSteps, pitchOrder } from '../../domain/guide'
import { wallHref } from '../../domain/scenarii/wall-types'
import { readStore } from '../../twin/request'
import { ResetPanel } from '../reset-panel'
import { PageSkeleton } from '../../components/ds/skeleton'
import { trGuide } from '../../lib/i18n/glossary-guide'
import { trScenario } from '../../lib/i18n/glossary-scenarios'
import { getT } from '../../lib/i18n/server'
import { pageTitle } from '../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Ghid de testare')
}

async function Steps() {
  await connection() // the links to tickets and campaigns are read from the data
  const { t, lang } = await getT()
  const steps = guideSteps((await readStore()))
  return (
    <ol id="pasi" className="grid scroll-mt-4 gap-4">
      {steps.map((s) => (
        <li key={s.n}>
          <Card>
            <div className="flex items-start gap-3">
              <span className="ds-step-dot mt-0.5 shrink-0" aria-hidden="true">{s.n}</span>
              <div className="grid min-w-0 gap-1.5">
                <h3 className="ds-title">{trGuide(lang, s.title)}</h3>
                <p className="ds-subtitle">{trGuide(lang, s.do)}</p>
                <p className="ds-body"><span className="font-semibold text-ink-2">{t('gd.see')}</span> {trGuide(lang, s.see)}</p>
                <p className="mt-1">
                  <ButtonLink variant="secondary" size="sm" href={s.href}>{trGuide(lang, s.link)}</ButtonLink>
                </p>
              </div>
            </div>
          </Card>
        </li>
      ))}
    </ol>
  )
}

export default async function Ghid() {
  const { t, lang } = await getT()
  return (
    <Page width="narrow" stagger className="grid content-start gap-6">
      <PageHeader title={t('gd.title')} subtitle={t('gd.sub')} className="!mb-0" action={<ButtonLink href="#pasi">{t('gd.begin')}</ButtonLink>} />

      <Card>
        <h2 className="ds-section-title">{t('gd.sim.title')}</h2>
        <ul className="mt-2 grid list-disc gap-1 pl-5 text-sm">
          <li><span className="font-semibold">{t('gd.sim.1.b')}</span>{t('gd.sim.1')}</li>
          <li><span className="font-semibold">{t('gd.sim.2.b')}</span>{t('gd.sim.2')}</li>
          <li><span className="font-semibold">{t('gd.sim.3.b')}</span>{t('gd.sim.3')}</li>
          <li><span className="font-semibold">{t('gd.sim.4.b')}</span>{t('gd.sim.4')}</li>
        </ul>
        <p className="mt-3 text-sm text-ink-3">{t('gd.sim.real')}</p>
      </Card>

      <div>
        <Suspense fallback={<PageSkeleton />}>
          <Steps />
        </Suspense>
      </div>

      <section aria-labelledby="prezentare">
        <h2 id="prezentare" className="ds-section-title">{t('gd.pitch.title')}</h2>
        <p className="mt-1 text-sm text-ink-3">{t('gd.pitch.text')}</p>
        <p className="mt-3 flex flex-wrap gap-4">
          <Link className="ds-link" href="/qr">{t('gd.pitch.qr')}</Link>
          <Link className="ds-link" href="/regie">{t('gd.pitch.regie')}</Link>
          <Link className="ds-link" href={wallHref()}>{t('gd.pitch.wall')}</Link>
          <Link className="ds-link" href={wallHref({ layout: 'eveniment' })}>{t('gd.pitch.event')}</Link>
        </p>
        <p className="mt-2 text-sm text-ink-3">{t('gd.pitch.wallText')}</p>
        <How label={t('gd.pitch.order')} className="mt-3">
          <ol className="grid gap-2">
            {pitchOrder().map((p) => (
              <li key={p.n}><span className="font-semibold text-ink">{p.n}. {trScenario(lang, p.title)}.</span> {trScenario(lang, p.summary)} <Link className="ds-link" href={p.wall}>{t('gd.pitch.wall')}</Link></li>
            ))}
          </ol>
        </How>
      </section>

      <section aria-labelledby="zero">
        <h2 id="zero" className="ds-section-title">{t('gd.zero.title')}</h2>
        <p className="mt-1 mb-3 text-sm text-ink-3">{t('gd.zero.text')}</p>
        <ResetPanel />
      </section>
    </Page>
  )
}
