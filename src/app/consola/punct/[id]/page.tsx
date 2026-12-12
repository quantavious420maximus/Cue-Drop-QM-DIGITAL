import Link from 'next/link'
import '../../../../components/console/titanium-b.css'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { WorkPointPanel } from '../../../../components/harta/point-panel'
import { Card } from '../../../../components/ui/card'
import { workPointView } from '../../../../domain/structura/workpoint-view'
import { requireView } from '../../../../lib/session'
import { readStore } from '../../../../twin/request'
import { EditWorkPoint } from './forms'
import { PageSkeleton } from '../../../../components/ds/skeleton'
import { getT } from '../../../../lib/i18n/server'
import { pageTitle } from '../../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Punct de lucru')
}

async function Content({ params }: { params: PageProps<'/consola/punct/[id]'>['params'] }) {
  await connection() // the people on duty and the open tasks change at runtime
  const store = await readStore()
  await requireView(store, { page: 'harta' })
  const { id } = await params
  const view = workPointView(store, decodeURIComponent(id), new Date())
  if (!view) notFound()
  const point = view.work_point
  const { lang, t } = await getT()
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <Card>
        <WorkPointPanel view={view} lang={lang} />
      </Card>
      {/* renaming and moving a place is rare: folded, so the page is what happens at the place */}
      <details className="ds-card tb-panel tb-fold h-fit" data-testid="punct-edit">
        <summary>{t('punct.edit')}</summary>
        <div className="tb-panel-body">
          <p className="tb-quiet">{t('punct.edit.text')}</p>
          <EditWorkPoint id={point.id} name={point.display_name} x={point.x} z={point.z} />
        </div>
      </details>
    </div>
  )
}

export default async function Punct({ params }: PageProps<'/consola/punct/[id]'>) {
  const { t } = await getT()
  return (
    <div>
      <p className="mb-3 text-sm"><Link className="ds-link" href="/consola">{t('punct.back')}</Link></p>
      <Suspense fallback={<PageSkeleton />}>
        <Content params={params} />
      </Suspense>
    </div>
  )
}
