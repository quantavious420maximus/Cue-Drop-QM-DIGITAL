import Image from 'next/image'
import { frontrowView } from '../../../../lib/frontrow/render'
import { portrait, picture, campaignOf } from '../../../../domain/frontrow/catalog'
import { CopyRef } from '../../../../components/frontrow/copy-ref'
import { launchTime } from '../../../../domain/frontrow/missions'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Badge } from '../../../../components/ds/badge'
import { ButtonLink } from '../../../../components/ds/button'
import { Card } from '../../../../components/ds/card'
import { Breadcrumb, Notice, Page, PageHeader } from '../../../../components/ds/page'
import { MissionMeta, ProofLink, StatusBadge } from '../../../../components/frontrow/parts'
import { SubmitProof } from '../../../../components/frontrow/submit-proof'
import { LIVE_WAYS } from '../../../../domain/frontrow/config'
import { activeSubmissionOf, missionRows } from '../../../../domain/frontrow/queries'
import { LangProvider } from '../../../../lib/i18n/client'
import { trFrontrow } from '../../../../lib/i18n/glossary-frontrow'
import { getT } from '../../../../lib/i18n/server'
import { pageTitle } from '../../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Misiune')
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  await connection()
  const { id } = await params
  const { t, lang } = await getT()
  const { state, member } = await frontrowView()
  const row = missionRows(state, new Date()).find((r) => r.mission.id === id)
  if (!row) notFound()
  const mine = member?.fanId ? activeSubmissionOf(state, member.fanId, id) : undefined
  return (
    <LangProvider lang={lang}>
      <Page width="narrow">
        <Breadcrumb items={[{ label: t('fr.miss.title'), href: '/frontrow/misiuni' }, { label: trFrontrow(lang, row.mission.title) }]} />
        <div className="fr-image mb-4 rounded-2xl"><Image unoptimized width={960} height={960} alt="" src={picture(portrait(row.artist?.name))} /><span>{row.artist?.name}</span><b>+{row.mission.basePoints} pct</b></div>
        <PageHeader title={trFrontrow(lang, row.mission.title)} subtitle={trFrontrow(lang, row.mission.description)} />
        <MissionMeta row={row} t={t} lang={lang} />
        {campaignOf(id) && <div className="grid gap-3 mt-4">
          {id === 'fr-m-2' && <p>{state.submissions.filter(s => s.missionId === id && s.status === 'aprobata').length} / 10.000</p>}
          <p>{lang === 'ro' ? 'Trimite linkul dovezii. Organizatorul verifică înainte de acordarea punctelor.' : 'Submit your proof link. An organiser checks it before awarding points.'}</p>
          {id === 'fr-m-1' && <CopyRef link="#FrontRowINNA" label={lang === 'ro' ? 'Copiază #FrontRowINNA' : 'Copy #FrontRowINNA'} />}
          {id === 'fr-m-5' && <p>{launchTime(row.mission.createdAt).toLocaleDateString(lang === 'ro' ? 'ro-RO' : 'en-GB', {timeZone:'Europe/Bucharest'})}
            {lang === 'ro' ? ' · 18:00–19:00, ora Bucureștiului · 150 pct pentru dovezile trimise în acest interval, 75 în rest.' : ' · 18:00–19:00 Bucharest time · 150 points for proofs sent during this hour, 75 otherwise.'}</p>}
          {row.artist && <ButtonLink href={'/frontrow/feed?artist=' + encodeURIComponent(row.artist.slug)} variant="secondary">Feed · {row.artist.name}</ButtonLink>}
          {['fr-m-0','fr-m-1','fr-m-2','fr-m-4'].includes(id) && <ButtonLink href="/frontrow/studio" variant="secondary">Fan Studio</ButtonLink>}
        </div>}
        <section className="mt-6 grid gap-3" aria-labelledby="trimite">
          <h2 id="trimite" className="ds-section-title">{t('fr.miss.send')}</h2>
          {row.state !== 'open' ? (
            <Notice tone="warn">{t('fr.miss.notOpen')}</Notice>
          ) : !member ? (
            <Card className="grid gap-3 p-5">
              <p className="ds-subtitle">{t('fr.miss.needEnter')}</p>
              <ButtonLink href="/frontrow/intra" size="lg">{t('fr.land.enter')}</ButtonLink>
            </Card>
          ) : mine ? (
            <Card className="grid gap-2 p-5">
              <p className="ds-title">{t('fr.miss.yours')}</p>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={mine.status} t={t} />
                <ProofLink s={mine} t={t} />
              </div>
              {mine.status === 'de_aprobat' && <p className="ds-body">{t('fr.miss.sent')}</p>}
            </Card>
          ) : (
            <Card className="p-5">
              <SubmitProof missionId={row.mission.id} ways={row.mission.ways} liveWays={[...LIVE_WAYS]} />
            </Card>
          )}
          {row.state === 'open' && member && !mine && row.mission.ways.length === 1 && <Badge tone="neutral" className="justify-self-start">{t('fr.miss.way.propriu')}</Badge>}
        </section>
      </Page>
    </LangProvider>
  )
}

export default function MissionPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={null}>
      <Content params={params} />
    </Suspense>
  )
}
