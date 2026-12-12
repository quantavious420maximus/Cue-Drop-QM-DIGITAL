import { connection } from 'next/server'
import { Suspense } from 'react'
import { Figures } from '../../../components/console/calm'
import { ButtonLink } from '../../../components/ds/button'
import { PageHeader } from '../../../components/ds/page'
import { Panel } from '../../../components/ds/panel'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { trackedBlock } from '../../../domain/bucla/funnel'
import { ALL_ACCOUNTS } from '../../../domain/financiar/access'
import { financeNow } from '../../../domain/financiar/clock'
import { invoiceRows } from '../../../domain/financiar/views'
import { formatMoney, formatNumber } from '../../../lib/i18n/lang'
import { getT } from '../../../lib/i18n/server'
import { pageTitle } from '../../../lib/i18n/titles'
import { requireView } from '../../../lib/session'
import { readStore } from '../../../twin/request'

export async function generateMetadata() {
  return pageTitle('Dashboard financiar')
}

async function Overview() {
  await connection()
  const store = await readStore()
  await requireView(store, { page: 'harta' })
  const { lang, t } = await getT()
  const ro = lang === 'ro'
  const invoices = invoiceRows(store, ALL_ACCOUNTS, financeNow(store, new Date()))
  const line = (art: 'payment' | 'tasks' | 'check' | 'refund', label: string, direction: 'de_incasat' | 'de_platit', settled: boolean) => {
    const rows = invoices.filter(r => r.direction === direction && (r.status === 'platita') === settled)
    const amount = rows.reduce((sum, r) => sum + r.invoice.amount, 0)
    return {
      art, label, amount, value: invoices.length ? formatMoney(lang, amount) : t('pg.money.na'),
      detail: (ro ? 'Facturi incluse · ' : 'Invoices included · ') + formatNumber(lang, rows.length),
      href: settled ? '/consola/facturi?stare=toate' : '/consola/facturi',
    }
  }
  const summary = [
    line('payment', ro ? 'Încasat' : 'Collected', 'de_incasat', true),
    line('tasks', ro ? 'De încasat' : 'Receivable', 'de_incasat', false),
    line('check', ro ? 'Plătit' : 'Paid', 'de_platit', true),
    line('refund', ro ? 'De plătit' : 'Payable', 'de_platit', false),
  ]
  const { totals } = trackedBlock(store)
  return (
    <div className="grid min-w-0 gap-5">
      <PageHeader section title={ro ? 'Dashboard financiar' : 'Financial overview'} subtitle={ro
        ? 'Date de test · Totaluri calculate din registrul facturilor, după direcția și starea fiecărei facturi.'
        : 'Test data · Invoice totals grouped by direction and payment status.'}
        action={<ButtonLink href="/consola/facturi?stare=restante" variant="secondary">{ro ? 'Vezi restanțele' : 'View overdue invoices'}</ButtonLink>} />
      <Figures className="ds-totals" stats={summary} />
      {invoices.length > 0 && <div className="orbit-balances">
        {[0, 2].map(i => {
          const paid = summary[i].amount
          const total = paid + summary[i+1].amount
          const label = i === 0 ? (ro ? 'Încasări' : 'Collections') : (ro ? 'Plăți' : 'Payments')
          const ratio = total > 0 && paid >= 0 && paid <= total ? paid / total : null
          return <div key={label} className="orbit-record">
            <div className="orbit-meta"><h3>{label}</h3>
              <strong>{ratio === null ? t('pg.money.na') : Math.round(100 * ratio) + '%'}</strong>
            </div>
            {ratio !== null && <progress aria-label={label} max={total} value={paid} />}
            <span>{formatMoney(lang, paid)} {ro ? 'din' : 'of'} {formatMoney(lang, total)}</span>
          </div>
        })}
      </div>}
      <Panel title={ro ? 'De la clip la comandă' : 'From clip to order'}
        subtitle={ro ? 'Sesiuni urmărite prin linkurile clipurilor din magazinul demo.' : 'Sessions tracked through clip links in the demo shop.'}
        action={<ButtonLink href="/consola/bucla" variant="secondary">{ro ? 'Vezi conversiile' : 'View conversions'}</ButtonLink>}>
        <Figures className="ds-totals" stats={[
          { label: ro ? 'Deschideri' : 'Opens', value: formatNumber(lang, totals.opens) },
          { label: ro ? 'Coșuri' : 'Carts', value: formatNumber(lang, totals.carts) },
          { label: ro ? 'Sesiuni cu comandă' : 'Ordering sessions', value: formatNumber(lang, totals.orders) },
          { label: ro ? 'Valoare atribuită' : 'Attributed value', value: formatMoney(lang, totals.value) },
        ]} />
        <details className="ds-how mt-4"><summary>{ro ? 'Cum calculăm valoarea' : 'How value is calculated'}</summary><p className="ds-body">{ro
          ? 'Valoarea atribuită însumează comenzile legate de clipuri. Pentru a estima vânzările suplimentare ar trebui să comparăm cu un grup de control. Date insuficiente pentru ROI.'
          : 'Attributed value sums orders linked to clips. Measuring incremental sales requires a comparison with a control group. Insufficient data for ROI.'}</p></details>
      </Panel>
    </div>
  )
}

export default function Finance() {
  return <Suspense fallback={<PageSkeleton />}><Overview /></Suspense>
}
