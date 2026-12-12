import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Workbench } from '../../../../components/jackpot/workbench'
import { ButtonLink } from '../../../../components/ui/button'
import { Breadcrumb, PageHeader, Intro, StatRow } from '../../../../components/ds/page'
import { HeadActions } from '../../../../components/studio/workspace'
import { PageSkeleton } from '../../../../components/ds/skeleton'
import { opensStudio, studioWho, whoIsPost, type StudioWho } from '../../../../domain/studio/roles'
import { clipsFor, creatorModels } from '../../../../domain/studio/views'
import { getT } from '../../../../lib/i18n/server'
import { currentAccess } from '../../../../lib/session'
import { readStore } from '../../../../twin/request'
import { pageTitle } from '../../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Jackpot UGC')
}

const one = (v: string | string[] | undefined): string | null => (typeof v === 'string' && v !== '' ? v : null)

async function Content({ searchParams }: { searchParams: PageProps<'/consola/studio/jackpot'>['searchParams'] }) {
  await connection() // the models and the clips move with time
  const store = await readStore()
  const access = await currentAccess()
  const { t, lang } = await getT()
  const params = await searchParams
  const real = studioWho(store, access, new Date())
  const as = one(params.ca)
  // the owner may look at the page as one post sees it: that only narrows what is shown
  const who: StudioWho = real.kind === 'owner' && as ? whoIsPost(store, as) : real
  if (!opensStudio(who)) notFound()
  const now = new Date()
  const models = who.creator ? creatorModels(store, who, now) : []
  const sent = clipsFor(store, who, now).filter((c) => c.jackpot !== null)
  return (
    <div className="grid gap-3">
      <Intro text={t('pg.jp.intro')} more={t('cn.how')} />
      <StatRow kpi stats={[
        { art: 'film', label: lang === 'ro' ? 'Clipuri Jackpot' : 'Jackpot clips', value: sent.length },
        ...(who.creator ? [{ art: 'mic' as const, label: lang === 'ro' ? 'Modele disponibile' : 'Available models', value: models.length }] : []),
      ]} />
      <div className="flex flex-wrap items-center gap-3" data-testid="montage-link">
        <ButtonLink href={`/consola/studio/jackpot/montaj${as ? `?ca=${encodeURIComponent(as)}` : ''}`}>{t('mt.link')}</ButtonLink>
        <span className="text-sm text-ink-3">{t('mt.link.hint')}</span>
      </div>
      <div data-tour="jackpot">
        <Workbench models={models} canCreate={who.creator} sent={sent} as={real.kind === 'owner' && as ? as : ''} exportable />
      </div>
    </div>
  )
}

export default function JackpotPage({ searchParams }: PageProps<'/consola/studio/jackpot'>) {
  return (
    <div>
      <PageHeader breadcrumb={<Breadcrumb items={[{ label: 'Event Control', href: '/control' }, { label: 'Studio', href: '/consola/studio' }, { label: 'Jackpot UGC' }]} />} title="Jackpot UGC" action={<HeadActions />} />
      <div>
        <Suspense fallback={<PageSkeleton />}>
          <Content searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  )
}
