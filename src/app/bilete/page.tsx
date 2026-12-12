import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Badge } from '../../components/ui/badge'
import { Card } from '../../components/ui/card'
import { planForOrder } from '../../domain/installment-plans'
import { formatRonIn, showDateIn } from '../../domain/suport/templates'
import { getT } from '../../lib/i18n/server'
import { readStore } from '../../twin/request'
import { PageSkeleton } from '../../components/ds/skeleton'
import { Page, PageHeader } from '../../components/ds/page'
import { pageTitle } from '../../lib/i18n/titles'
import { ticketing } from '../../domain/platform'

export async function generateMetadata() {
  return pageTitle('Bilete de test')
}

async function Content() {
  await connection() // orders and tickets change at runtime
  const { t, lang } = await getT()
  const store = await readStore()
  const now = new Date()
  const orders = ticketing(store).orders().sort((a, b) => a.placed_at.localeCompare(b.placed_at))
  if (orders.length === 0) return <p className="ds-subtitle">{t('cf.bl.none')}</p>

  return (
    <div className="grid gap-4">
      {orders.map((o) => {
        const tickets = ticketing(store).tickets().filter((t) => t.order_increment_id === o.order_number)
        const plan = planForOrder(store, o.order_number, now)
        const fan = [...store.fans.values()].find((f) => f.email === o.email)
        return (
          <Card key={o.order_number}>
            <div className="flex flex-wrap items-center gap-2">
              <p className="ds-title">{fan?.display_name ?? o.email}</p>
              <Badge>{t('sh.testData')}</Badge>
              {o.coupon_owner && <Badge tone="accent">{t('cf.bl.coupon')}</Badge>}
            </div>
            <p className="ds-subtitle ds-num mt-1 [overflow-wrap:anywhere]">
              {t('cf.bl.line', { email: o.email, order: o.order_number, date: showDateIn(lang, o.placed_at.slice(0, 10)), total: formatRonIn(lang, o.totals.grand_total) })}
              {plan ? t('cf.bl.rates', { paid: plan.paid_count, count: plan.installments_count }) : ''}
            </p>
            <ul className="ds-asklist mt-3 rounded-ctl border border-edge">
              {tickets.map((tk, i) => (
                <li key={tk.barcode} className="border-t border-edge first:border-t-0">
                  <Link className="ds-rowlink !py-2.5 !px-3" href={`/bilet/${tk.barcode}`}>
                    <span className="grid min-w-0 gap-0.5">
                      <span className="ds-title text-brand-ink">{tickets.length > 1 ? t('cf.bl.ofN', { i: i + 1, n: tickets.length }) : t('cf.bl.ticket')}</span>
                      <span className="ds-body">{tk.name}</span>
                    </span>
                    <span className="ds-rowlink-chev" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )
      })}
    </div>
  )
}

export default async function Bilete() {
  const { t } = await getT()
  return (
    <Page width="narrow">
      <PageHeader title={<>{t('sh.tickets')} <Badge>{t('sh.testData')}</Badge></>} subtitle={t('cf.bl.sub')} />
      <Suspense fallback={<PageSkeleton />}>
        <Content />
      </Suspense>
    </Page>
  )
}
