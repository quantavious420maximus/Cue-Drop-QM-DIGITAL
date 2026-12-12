import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Breadcrumb, PageHeader } from '../../../../../../components/ds/page'
import { HeadActions } from '../../../../../../components/studio/workspace'
import { PageSkeleton } from '../../../../../../components/ds/skeleton'
import { MontageClipView } from '../../../../../../components/jackpot/montage/montage-clip'
import { Card } from '../../../../../../components/ui/card'
import { opensStudio, studioWho } from '../../../../../../domain/studio/roles'
import { clipsFor } from '../../../../../../domain/studio/views'
import { getT } from '../../../../../../lib/i18n/server'
import { pageTitle } from '../../../../../../lib/i18n/titles'
import { currentAccess } from '../../../../../../lib/session'
import { readStore } from '../../../../../../twin/request'

export async function generateMetadata() {
  return pageTitle('Clip Jackpot')
}

const when = (iso: string | null): string => (iso ? iso.slice(0, 16).replace('T', ' ') : '')

async function Content({ params }: { params: PageProps<'/consola/studio/jackpot/clip/[id]'>['params'] }) {
  await connection()
  const store = await readStore()
  const access = await currentAccess()
  const { t } = await getT()
  const { id } = await params
  const who = studioWho(store, access, new Date())
  if (!opensStudio(who)) notFound()
  // the same rule as the queue: a session reads the clips it may read, nothing else
  const clip = clipsFor(store, who, new Date()).find((c) => c.id === id && c.montage !== null)
  if (!clip) notFound()
  return (
    <div className="grid max-w-md gap-4">
      <Card>
        <MontageClipView clip={clip} />
      </Card>
      <p className="text-xs text-ink-3" data-testid="clip-trail">
        {t('mt.clip.trail', { by: clip.trail.requested_by, at: when(clip.trail.requested_at), consent: clip.trail.consent_id, version: clip.trail.consent_version })}
        {clip.trail.decided_by ? ` ${t('pg.jp.trail.decided', { by: clip.trail.decided_by, decision: clip.trail.decision_id ?? '', consent: clip.trail.consent_id, version: clip.trail.consent_version })}` : ''}
      </p>
    </div>
  )
}

export default async function ClipPage({ params }: PageProps<'/consola/studio/jackpot/clip/[id]'>) {
  const { t } = await getT()
  return (
    <div>
      <PageHeader breadcrumb={<Breadcrumb items={[{ label: 'Event Control', href: '/control' }, { label: 'Studio', href: '/consola/studio' }, { label: 'Jackpot UGC', href: '/consola/studio/jackpot' }, { label: t('mt.clip.page') }]} />} title={t('mt.clip.page')} action={<HeadActions />} />
      <div>
        <Suspense fallback={<PageSkeleton />}>
          <Content params={params} />
        </Suspense>
      </div>
    </div>
  )
}
