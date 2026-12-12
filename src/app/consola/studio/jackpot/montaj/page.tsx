import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Breadcrumb, PageHeader, Intro } from '../../../../../components/ds/page'
import { HeadActions } from '../../../../../components/studio/workspace'
import { PageSkeleton } from '../../../../../components/ds/skeleton'
import { MontageStudio } from '../../../../../components/jackpot/montage/montage-studio'
import { actsOf } from '../../../../../domain/logistica/acts'
import { opensStudio, studioWho, whoIsPost, type StudioWho } from '../../../../../domain/studio/roles'
import { clipsFor, creatorModels } from '../../../../../domain/studio/views'
import { getT } from '../../../../../lib/i18n/server'
import { pageTitle } from '../../../../../lib/i18n/titles'
import { currentAccess } from '../../../../../lib/session'
import { readStore } from '../../../../../twin/request'

export async function generateMetadata() {
  return pageTitle('Montaj Jackpot')
}

const one = (v: string | string[] | undefined): string | null => (typeof v === 'string' && v !== '' ? v : null)

async function Content({ searchParams }: { searchParams: PageProps<'/consola/studio/jackpot/montaj'>['searchParams'] }) {
  await connection() // the models and the clips move with time
  const store = await readStore()
  const access = await currentAccess()
  const { t } = await getT()
  const params = await searchParams
  const real = studioWho(store, access, new Date())
  const as = one(params.ca)
  // the owner may look at the page as one post sees it: that only narrows what is shown
  const who: StudioWho = real.kind === 'owner' && as ? whoIsPost(store, as) : real
  if (!opensStudio(who)) notFound()
  const now = new Date()
  const models = who.creator ? creatorModels(store, who, now) : []
  const sent = clipsFor(store, who, now).filter((c) => c.montage !== null)
  // with no artist model ready nobody can make a clip yet: the page says how one comes to be, and the card of the tour says the same
  const noModels = who.creator && models.length === 0
  const act = actsOf(store)[1] ?? actsOf(store)[0] ?? null
  const ca = real.kind === 'owner' && as ? `?ca=${encodeURIComponent(as)}` : ''
  return (
    <div className="grid gap-3">
      <Intro text={t('mt.intro')} more={t('cn.how')} />
      <div data-tour="montaj" data-tour-empty={noModels ? 'true' : undefined}>
        <MontageStudio models={models} canCreate={who.creator} sent={sent} as={real.kind === 'owner' && as ? as : ''} artistHref={act ? `/artist/${act.slug}` : null} studioHref={`/consola/studio${ca}`} />
      </div>
    </div>
  )
}

export default async function MontajPage({ searchParams }: PageProps<'/consola/studio/jackpot/montaj'>) {
  const { t } = await getT()
  return (
    <div>
      <PageHeader breadcrumb={<Breadcrumb items={[{ label: 'Event Control', href: '/control' }, { label: 'Studio', href: '/consola/studio' }, { label: 'Jackpot UGC', href: '/consola/studio/jackpot' }, { label: t('mt.page.title') }]} />} title={t('mt.page.title')} action={<HeadActions />} />
      <div>
        <Suspense fallback={<PageSkeleton />}>
          <Content searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  )
}
