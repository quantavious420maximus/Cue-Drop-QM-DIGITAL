import { Figures } from '../../../components/console/calm'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { ActionForm } from '../../../components/financiar/action-form'
import { FinHeader } from '../../../components/financiar/fin-header'
import { Badge } from '../../../components/ui/badge'
import { Table, Td, Th } from '../../../components/ui/table'
import { getT } from '../../../lib/i18n/server'
import type { Key } from '../../../lib/i18n'
import type { ContractStatus } from '../../../domain/financiar/types'
import { contractRows } from '../../../domain/financiar/views'
import { accountDepartments, finViewFor, leiIn, shortDay, termLabel } from '../../../lib/fin-page'
import { contractRecord } from '../../../domain/dosar/contracts'
import Link from 'next/link'
import { requireView } from '../../../lib/session'
import { readStore } from '../../../twin/request'
import { advanceContractAction } from './actions'
import { Frame, Panel } from '../../../components/console/titanium'
import { LinkTabs } from '../../../components/ds/page'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { pageTitle } from '../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Contracte')
}

const TONE: Record<ContractStatus, 'neutral' | 'accent' | 'success' | 'warn'> = { ciorna: 'neutral', semnat: 'accent', in_derulare: 'success', incheiat: 'neutral' }

const FILTERS = ['toate', 'ciorna', 'semnat', 'in_derulare', 'incheiat'] as const

async function Content({ searchParams }: { searchParams: PageProps<'/consola/contracte'>['searchParams'] }) {
  await connection()
  const store = await readStore()
  await requireView(store, { page: 'harta' })
  const q = await searchParams
  const { lang, t } = await getT()
  const lei = leiIn(lang)
  const day = (iso: string) => shortDay(lang, iso)
  const { view, dep } = finViewFor(store, q.dep)
  const all = contractRows(store, view)
  const filter = FILTERS.find((f) => f === q.stare) ?? 'toate'
  const rows = filter === 'toate' ? all : all.filter((r) => r.contract.status === filter)
  return (
    <Frame>
      <FinHeader current="contracte" title={t('fin.ctr.title')} departments={accountDepartments(store)} dep={dep}>
        <p>{t('fin.ctr.how')}</p>
      </FinHeader>
      <Figures kpi className="tb-kpis" stats={[
        { art: 'report', label: t('fin.ctr.status.ciorna'), value: all.filter(r => r.contract.status === 'ciorna').length },
        { art: 'tasks', label: t('fin.ctr.status.semnat'), value: all.filter(r => r.contract.status === 'semnat').length },
        { art: 'refund', label: t('fin.ctr.status.in_derulare'), value: all.filter(r => r.contract.status === 'in_derulare').length },
        { art: 'check', label: t('fin.ctr.status.incheiat'), value: all.filter(r => r.contract.status === 'incheiat').length },
      ]} />
      <Panel>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <LinkTabs scroll label={t('calm.ctr.filter')} items={FILTERS.map((f) => ({ href: `/consola/contracte?${new URLSearchParams({ ...(f === 'toate' ? {} : { stare: f }), ...(dep ? { dep } : {}) }).toString()}`, label: f === 'toate' ? t('calm.ctr.all', { n: all.length }) : `${t(`fin.ctr.status.${f}` as Key)} ${all.filter((r) => r.contract.status === f).length}`, current: filter === f }))} />
        <p className="ds-subtitle">{t('fin.ctr.sum', { n: rows.length })}</p>
      </div>
      <Table bare phoneLimit={15} search>
        <thead>
          <tr>
            <Th>{t('fin.ctr.col.contract')}</Th>
            <Th>{t('fin.ctr.col.parties')}</Th>
            <Th>{t('fin.ctr.col.subject')}</Th>
            <Th num>{t('fin.ctr.col.value')}</Th>
            <Th>{t('fin.ctr.col.period')}</Th>
            <Th>{t('fin.col.status')}</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ contract: c, firm, department, owner, place, invoiced, paid }) => (
            <tr key={c.id} data-status={c.status}>
              <Td role="primary"><Link className="ds-link whitespace-nowrap" href={`/consola/contracte/${encodeURIComponent(c.id)}`} title={t('calm.ctr.open')}>{contractRecord(store, c).number}</Link><span className="ds-wide block whitespace-nowrap text-xs text-ink-3">{contractRecord(store, c).signed_at ? t('fin.ctr.signed', { date: day(String(contractRecord(store, c).signed_at)) }) : t('fin.ctr.unsigned')}</span></Td>
              <Td role="meta" title={`${owner} · ${place}`}>{firm}<span className="ds-wide block text-xs text-ink-3">{department}</span></Td>
              <Td>{c.subject}</Td>
              <Td num role="value" title={`${t('fin.ctr.col.invoiced')}: ${lei(invoiced)}, ${t('fin.ctr.paid', { sum: lei(paid) })}`}>{lei(c.value)}</Td>
              <Td className="text-xs" title={c.terms.map((term) => `${termLabel(lang, term.label)} ${day(term.due)}`).join(' · ')}>{t('fin.ctr.period', { start: day(c.start), end: day(c.end) })}</Td>
              <Td role="action">
                <Badge tone={TONE[c.status]}>{t(`fin.ctr.status.${c.status}` as Key)}</Badge>
                {c.status !== 'incheiat' && <div className="mt-1 max-sm:mt-0"><ActionForm action={advanceContractAction} fields={{ id: c.id }} label={t(`fin.ctr.next.${c.status}` as Key)} ask={c.status === 'in_derulare' ? { title: t('fin.ctr.end.title', { number: contractRecord(store, c).number }), text: t('fin.ctr.end.text', { firm }), yes: t('fin.ctr.end.yes'), cancel: t('dlg.cancel') } : undefined} /></div>}
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
      </Panel>
    </Frame>
  )
}

export default function Contracte({ searchParams }: PageProps<'/consola/contracte'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  )
}
