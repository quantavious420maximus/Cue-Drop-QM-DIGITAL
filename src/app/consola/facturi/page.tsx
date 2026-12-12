import { Figures } from '../../../components/console/calm'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { ActionForm } from '../../../components/financiar/action-form'
import { FinHeader } from '../../../components/financiar/fin-header'
import { EmptyState } from '../../../components/ds/empty-state'
import { LinkTabs } from '../../../components/ds/page'
import { Badge } from '../../../components/ui/badge'
import { Table, Td, Th } from '../../../components/ui/table'
import { financeNow } from '../../../domain/financiar/clock'
import { getT } from '../../../lib/i18n/server'
import type { Key } from '../../../lib/i18n'
import type { InvoiceStatus } from '../../../domain/financiar/types'
import { invoiceRows } from '../../../domain/financiar/views'
import { accountDepartments, finViewFor, leiIn, shortDay } from '../../../lib/fin-page'
import { requireView } from '../../../lib/session'
import { readStore } from '../../../twin/request'
import { approveInvoiceAction, payInvoiceAction } from './actions'
import { Frame, Panel } from '../../../components/console/titanium'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { pageTitle } from '../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Facturi')
}

const TONE: Record<InvoiceStatus, 'neutral' | 'accent' | 'success' | 'error'> = { emisa: 'neutral', aprobata: 'accent', platita: 'success', restanta: 'error' }
const FILTERS = ['deschise', 'restante', 'toate'] as const

async function Content({ searchParams }: { searchParams: PageProps<'/consola/facturi'>['searchParams'] }) {
  await connection()
  const store = await readStore()
  await requireView(store, { page: 'harta' })
  const q = await searchParams
  const { lang, t } = await getT()
  const lei = leiIn(lang)
  const { view, dep } = finViewFor(store, q.dep)
  const filter = typeof q.stare === 'string' && ['restante', 'toate'].includes(q.stare) ? q.stare : 'deschise'
  const all = invoiceRows(store, view, financeNow(store, new Date()))
  const rows = all.filter((r) => (filter === 'toate' ? true : filter === 'restante' ? r.status === 'restanta' : r.status !== 'platita'))
  const sum = (list: typeof all) => list.reduce((n, r) => n + r.invoice.amount, 0)
  const late = all.filter((r) => r.status === 'restanta')
  return (
    <Frame>
      <FinHeader current="facturi" title={t('fin.inv.title')} departments={accountDepartments(store)} dep={dep}>
        <p>{t('fin.inv.how', { pay: all.filter((r) => r.direction === 'de_platit').length, collect: all.filter((r) => r.direction === 'de_incasat').length })}</p>
      </FinHeader>
      <Figures kpi className="tb-kpis" stats={[
        { art: 'report', label: t('fin.inv.title'), value: all.length },
        { art: 'tasks', label: t('fin.inv.filter.deschise'), value: all.filter(r => r.status !== 'platita').length },
        { art: 'refund', label: t('fin.inv.filter.restante'), value: late.length },
        { art: 'payment', label: lang === 'ro' ? 'Suma restantă' : 'Overdue amount', value: lei(sum(late)) },
      ]} />
      <Panel>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <LinkTabs label={t('fin.inv.filter')} items={FILTERS.map((f) => ({ href: `/consola/facturi?stare=${f}${dep ? `&dep=${dep}` : ''}`, label: t(`fin.inv.filter.${f}` as Key), current: filter === f }))} />
      </div>
      <Table bare phoneLimit={15} search>
        <thead>
          <tr>
            <Th>{t('fin.inv.col.invoice')}</Th>
            <Th>{t('fin.inv.col.firm')}</Th>
            <Th num>{t('fin.inv.col.amount')}</Th>
            <Th>{t('fin.inv.col.due')}</Th>
            <Th>{t('fin.col.status')}</Th>
            <Th>{t('fin.inv.col.approval')}</Th>
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, 150).map((r) => (
            <tr key={r.invoice.id}>
              <Td role="primary">{r.number}<span className="ds-wide block text-xs text-ink-3">{t(r.direction === 'de_platit' ? 'fin.inv.dir.pay' : 'fin.inv.dir.collect', { date: shortDay(lang, r.invoice.issued) })}</span></Td>
              <Td role="meta">{r.firm}<span className="ds-wide block text-xs text-ink-3">{r.contract_subject}, {r.department}</span></Td>
              <Td num role="value">{lei(r.invoice.amount)}</Td>
              <Td role="meta" labelled>{shortDay(lang, r.invoice.due)}</Td>
              <Td role="meta"><Badge tone={TONE[r.status]}>{r.days_late > 0 ? (r.days_late === 1 ? t('fin.inv.late.one') : t('fin.inv.late.many', { n: r.days_late })) : t(`fin.inv.status.${r.status}` as Key)}</Badge></Td>
              <Td role="action" className="text-xs">
                <span className="block text-ink-3 max-sm:mr-auto">{t(r.invoice.status === 'platita' ? 'fin.inv.step.paid' : r.invoice.approval_finance ? 'fin.inv.step.finance' : r.invoice.approval_department ? 'fin.inv.step.department' : 'fin.inv.step.waiting')}</span>
                {r.status !== 'platita' && !r.invoice.approval_department && <ActionForm action={approveInvoiceAction} fields={{ id: r.invoice.id, step: 'departament' }} label={t('fin.inv.approve.department')} />}
                {r.status !== 'platita' && r.invoice.approval_department && !r.invoice.approval_finance && <ActionForm action={approveInvoiceAction} fields={{ id: r.invoice.id, step: 'financiar' }} label={t('fin.inv.approve.finance')} />}
                {r.status !== 'platita' && r.invoice.approval_finance && <ActionForm action={payInvoiceAction} fields={{ id: r.invoice.id }} label={t(r.direction === 'de_incasat' ? 'fin.inv.mark.collected' : 'fin.inv.mark.paid')} />}
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
      {rows.length > 150 && <p className="mt-2 text-xs text-ink-3">{t('fin.first', { n: 150, total: rows.length })}</p>}
      {rows.length === 0 && <div className="tb-item"><EmptyState title={t('fin.inv.empty')} /></div>}
      </Panel>
    </Frame>
  )
}

export default function Facturi({ searchParams }: PageProps<'/consola/facturi'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  )
}
