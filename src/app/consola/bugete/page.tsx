import { Figures } from '../../../components/console/calm'
import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { FinHeader } from '../../../components/financiar/fin-header'
import { Progress } from '../../../components/ds/progress'
import { Badge } from '../../../components/ui/badge'
import { Table, Td, Th } from '../../../components/ui/table'
import { getT } from '../../../lib/i18n/server'
import { budgetRows } from '../../../domain/financiar/views'
import { accountDepartments, finViewFor, leiIn } from '../../../lib/fin-page'
import { requireView } from '../../../lib/session'
import { readStore } from '../../../twin/request'
import { Frame, Panel } from '../../../components/console/titanium'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { pageTitle } from '../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Bugete')
}

async function Content({ searchParams }: { searchParams: PageProps<'/consola/bugete'>['searchParams'] }) {
  await connection()
  const store = await readStore()
  await requireView(store, { page: 'harta' })
  const q = await searchParams
  const { lang, t } = await getT()
  const formatLei = leiIn(lang)
  const { view, dep } = finViewFor(store, q.dep)
  const rows = budgetRows(store, view)
  const over = rows.filter((r) => r.over)
  return (
    <Frame>
      <FinHeader current="bugete" title={t('fin.bud.title')} departments={accountDepartments(store)} dep={dep}>
        <p>{t('fin.bud.intro')}</p>
      </FinHeader>
      <Figures kpi className="tb-kpis" stats={[
        { art: 'payment', label: t('fin.bud.col.allocated'), value: formatLei(rows.reduce((sum, r) => sum + r.allocated, 0)) },
        { art: 'tasks', label: t('fin.bud.col.committed'), value: formatLei(rows.reduce((sum, r) => sum + r.committed, 0)) },
        { art: 'check', label: t('fin.bud.col.paid'), value: formatLei(rows.reduce((sum, r) => sum + r.paid, 0)) },
        { art: 'chart', label: t('fin.bud.col.left'), value: formatLei(rows.reduce((sum, r) => sum + r.left, 0)) },
      ]} />
      <Panel sub={over.length === 0 ? t('fin.bud.over.none') : over.length === 1 ? t('fin.bud.over.one') : t('fin.bud.over.many', { n: over.length })}>
      <Table bare>
        <thead>
          <tr>
            <Th>{t('fin.col.department')}</Th>
            <Th num>{t('fin.bud.col.allocated')}</Th>
            <Th num>{t('fin.bud.col.committed')}</Th>
            <Th num>{t('fin.bud.col.paid')}</Th>
            <Th num>{t('fin.bud.col.left')}</Th>
            <Th>{t('fin.col.status')}</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.department_id}>
              <Td role="primary"><Link className="ds-link" href={`/consola/departament/${encodeURIComponent(r.department_id)}`}>{r.department}</Link><Progress className="mt-1.5 max-w-56 max-sm:hidden" value={r.allocated > 0 ? Math.min(1, r.committed / r.allocated) : 0} tone={r.over ? 'scarlet' : undefined} label={t('fin.bud.bar', { pct: r.allocated > 0 ? Math.round((r.committed / r.allocated) * 100) : 0 })} /></Td>
              <Td num role="meta" labelled>{formatLei(r.allocated)}</Td>
              <Td num role="meta" labelled>{formatLei(r.committed)}</Td>
              <Td num role="detail">{formatLei(r.paid)}</Td>
              <Td num role="value" className={r.over ? 'text-scarlet-ink' : ''}>{formatLei(r.left)}</Td>
              <Td role="meta">{r.over ? <Badge tone="error">{t('fin.bud.over', { sum: formatLei(r.committed - r.allocated) })}</Badge> : <span className="sr-only">{t('fin.bud.within')}</span>}</Td>
            </tr>
          ))}
        </tbody>
      </Table>
      </Panel>
    </Frame>
  )
}

export default function Bugete({ searchParams }: PageProps<'/consola/bugete'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  )
}
