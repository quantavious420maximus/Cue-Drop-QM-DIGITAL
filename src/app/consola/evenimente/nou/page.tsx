import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { PageHeader } from '../../../../components/ds/page'
import { PageSkeleton } from '../../../../components/ds/skeleton'
import { DetailsForm } from '../../../../components/evenimente/details-form'
import { Card } from '../../../../components/ui/card'
import { mayManageEvents } from '../../../../domain/evenimente/events'
import { MAX_EVENTS } from '../../../../domain/evenimente/types'
import { getT } from '../../../../lib/i18n/server'
import { pageTitle } from '../../../../lib/i18n/titles'
import { currentAccess } from '../../../../lib/session'
import { readStore } from '../../../../twin/request'
import { createEventAction } from '../actions'

export async function generateMetadata() {
  return pageTitle('Eveniment nou')
}

const one = (v: string | string[] | undefined): string => (typeof v === 'string' ? v : '')

async function Content({ searchParams }: { searchParams: PageProps<'/consola/evenimente/nou'>['searchParams'] }) {
  await connection()
  const real = await readStore()
  if (!mayManageEvents(await currentAccess())) notFound()
  const { t } = await getT()
  const q = await searchParams
  const codes = [...(one(q.e) === '' ? [] : one(q.e).split(',')), ...(real.evenimente.size >= MAX_EVENTS ? ['LIMIT_EVENTS'] : [])]
  return (
    <div className="grid gap-6">
      <PageHeader title={t('ev.new')} subtitle={t('ev.new.sub')} />
      <Card className="grid max-w-2xl gap-4" data-testid="step-panel-1" data-tour="newevent">
        <p className="ds-eyebrow">{t('ev.step.of', { n: 1 })}</p>
        <h2 className="ds-section-title">{t('ev.s1.title')}</h2>
        <p className="ds-body">{t('ev.s1.body')}</p>
        <DetailsForm t={t} action={createEventAction} values={{ name: one(q.name), starts_on: one(q.starts_on), ends_on: one(q.ends_on), venue: one(q.venue) }} codes={[...new Set(codes)]} submit={t('ev.f.create')} />
      </Card>
    </div>
  )
}

export default function EvenimentNou({ searchParams }: PageProps<'/consola/evenimente/nou'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  )
}
