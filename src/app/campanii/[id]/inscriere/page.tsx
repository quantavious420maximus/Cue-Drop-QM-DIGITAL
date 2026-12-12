import Link from 'next/link'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Badge } from '../../../../components/ui/badge'
import { ButtonLink } from '../../../../components/ui/button'
import { Card } from '../../../../components/ui/card'
import { getCampaign } from '../../../../domain/clipuri/campaign'
import { participantPage } from '../../../../domain/clipuri/leaderboard'
import { pickProviders } from '../../../../domain/clipuri/providers'
import { PLATFORM_LABEL } from '../../../../domain/clipuri/types'
import { readStore } from '../../../../twin/request'
import { ClipForm, ConnectForm, JoinForm } from './forms'
import { PageSkeleton } from '../../../../components/ds/skeleton'
import { Breadcrumb, Notice, Page } from '../../../../components/ds/page'
import { formatNumber } from '../../../../lib/i18n/lang'
import { getT } from '../../../../lib/i18n/server'
import { pageTitle } from '../../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Înscriere')
}

async function Content({ params, searchParams }: { params: PageProps<'/campanii/[id]/inscriere'>['params']; searchParams: PageProps<'/campanii/[id]/inscriere'>['searchParams'] }) {
  await connection() // the participant's accounts and clips change at runtime
  const { id } = await params
  const { fan } = await searchParams
  const { t, lang } = await getT()
  const store = await readStore()
  const campaign = getCampaign(store, decodeURIComponent(id))
  if (!campaign) notFound()
  const base = `/campanii/${encodeURIComponent(campaign.id)}`
  const fanId = typeof fan === 'string' ? fan : null
  const page = fanId ? participantPage(store, campaign.id, fanId) : null
  const crumbs = (
    <div>
      <Breadcrumb items={[{ label: campaign.title, href: base }, { label: t('cp.in.title') }]} />
      <h1 className="ds-pagehead-title mb-4">{t('cp.in.title')}</h1>
    </div>
  )

  if (campaign.status === 'ended') {
    return (
      <>
        {crumbs}
        <p className="ds-subtitle">{t('cp.in.ended')} <Link className="ds-link" href={base}>{t('cp.in.seeBoard')}</Link></p>
      </>
    )
  }

  if (!page || !fanId) {
    return (
      <>
        {crumbs}
        <Notice tone="warn" className="mb-3">{t('cp.f.demo')}</Notice>
        <Card>
          <h2 className="ds-section-title mb-1">{t('cp.in.step1')}</h2>
          <p className="ds-subtitle mb-4">{t('cp.in.step1.note', { n: campaign.rules.min_age })}</p>
          <JoinForm campaignId={campaign.id} minAge={campaign.rules.min_age} />
        </Card>
      </>
    )
  }

  const youtubeLive = pickProviders().some((p) => p.kind === 'youtube_api')
  const account = (a: (typeof page.accounts)[number]) => (a.provider === 'simulated' ? <Badge>{t('cp.acc.sim')}</Badge> : <Badge tone={a.verified ? 'success' : 'warn'}>{t(a.verified ? 'cp.acc.verified' : 'cp.acc.unverified')}</Badge>)
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      {crumbs}
      <Card>
        <p className="ds-eyebrow">{t('cp.in.as')}</p>
        <p className="ds-ticket-title">{page.display_name}</p>
        <p className="ds-subtitle ds-num mt-2">
          {t('cp.in.code')} <Badge tone="accent">{page.code}</Badge> {page.rank !== null ? t('cp.in.ranked', { rank: page.rank, views: formatNumber(lang, page.total_views) }) : t('cp.in.unranked')}
        </p>
        <p className="ds-body mt-1">{t('cp.in.codeHint')}</p>
      </Card>

      <Card>
        <h2 className="ds-section-title mb-3">{t('cp.in.step2')}</h2>
        {page.accounts.length > 0 && (
          <ul className="ds-subtitle mb-4 grid gap-1">
            {page.accounts.map((a) => (
              <li key={a.id}>
                {PLATFORM_LABEL[a.platform]} {a.handle} {account(a)}
              </li>
            ))}
          </ul>
        )}
        <ConnectForm campaignId={campaign.id} fanId={fanId} youtubeLive={youtubeLive} />
        <p className="ds-body mt-3">{t('cp.in.step2.note')}</p>
      </Card>

      <Card>
        <h2 className="ds-section-title mb-3">{t('cp.in.step3')}</h2>
        <p className="ds-subtitle mb-3">{t('cp.in.step3.note')}</p>
        <ClipForm campaignId={campaign.id} accounts={page.accounts.map((a) => ({ id: a.id, label: `${PLATFORM_LABEL[a.platform]} ${a.handle}` }))} />
        {page.clips.length > 0 && <p className="ds-subtitle ds-num mt-3">{page.clips.length === 1 ? t('cp.in.clips.one') : t('cp.in.clips.many', { n: page.clips.length })}</p>}
      </Card>

      <div>
        <ButtonLink href={`${base}/participant/${encodeURIComponent(fanId)}`}>{t('cp.in.myPage')}</ButtonLink>
      </div>
    </div>
  )
}

export default function Inscriere({ params, searchParams }: PageProps<'/campanii/[id]/inscriere'>) {
  return (
    <Page width="narrow" flush>
      <Suspense fallback={<PageSkeleton />}>
        <Content params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  )
}
