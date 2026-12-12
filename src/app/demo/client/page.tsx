import { connection } from 'next/server'
import { Suspense } from 'react'
import { Badge } from '../../../components/ui/badge'
import { Card } from '../../../components/ui/card'
import { DAY_PRODUCT_SKU } from '../../../domain/logistica/seed'
import { formatRonIn } from '../../../domain/suport/templates'
import { getT } from '../../../lib/i18n/server'
import { readStore } from '../../../twin/request'
import { BuyForm } from './form'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { Page, PageHeader } from '../../../components/ds/page'
import { pageTitle } from '../../../lib/i18n/titles'
import { ClientFrontrowCard } from '../../../components/frontrow/client-card'
import { ticketing } from '../../../domain/platform'
import { MESSAGE_ARTISTS } from '../../../domain/mesaj-artist/artists'

export async function generateMetadata() {
  return pageTitle('Biletul de o zi')
}

async function Content() {
  await connection() // the stock changes at runtime
  const { t, lang } = await getT()
  const store = await readStore()
  const product = ticketing(store).product(DAY_PRODUCT_SKU)
  if (!product || product.price === null) return <p className="ds-subtitle">{t('dc.none')}</p>
  return (
    <div className="grid gap-4">
      <Card>
        <div className="flex flex-wrap gap-2">
          <Badge tone="accent">{t('dc.day')}</Badge>
          <Badge tone="warn">{t('dc.demo')}</Badge>
        </div>
        <h2 className="ds-ticket-title mt-3">{product.name}</h2>
        <p className="ds-stat-value mt-1">{formatRonIn(lang, product.price)}</p>
        <p className="ds-subtitle mt-3 mb-5">{t('dc.note')}</p>
        <BuyForm artists={MESSAGE_ARTISTS} />
      </Card>
      <ClientFrontrowCard />
    </div>
  )
}

export default async function DemoClient() {
  const { t } = await getT()
  return (
    <Page width="form" flush>
      <PageHeader title={t('dc.title')} subtitle={t('dc.sub')} />
      <Suspense fallback={<PageSkeleton />}>
        <Content />
      </Suspense>
    </Page>
  )
}
