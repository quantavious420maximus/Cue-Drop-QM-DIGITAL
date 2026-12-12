import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { FinHeader } from '../../../components/financiar/fin-header'
import { Badge } from '../../../components/ui/badge'
import { Table, Td, Th } from '../../../components/ui/table'
import { getT } from '../../../lib/i18n/server'
import type { Key } from '../../../lib/i18n'
import { firmRows } from '../../../domain/financiar/views'
import { accountDepartments, finViewFor, leiIn } from '../../../lib/fin-page'
import { requireView } from '../../../lib/session'
import { readStore } from '../../../twin/request'
import { Figures, SeeAlso } from '../../../components/console/calm'
import { Frame, Panel } from '../../../components/console/titanium'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { pageTitle } from '../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Firme')
}

async function Content({ searchParams }: { searchParams: PageProps<'/consola/firme'>['searchParams'] }) {
  await connection()
  const store = await readStore()
  await requireView(store, { page: 'harta' })
  const q = await searchParams
  const { lang, t } = await getT()
  const lei = leiIn(lang)
  const num = (v: number): string => new Intl.NumberFormat(lang === 'en' ? 'en-GB' : 'ro-RO').format(v)
  const { view, dep } = finViewFor(store, q.dep)
  const rows = firmRows(store, view)
  const picked = typeof q.firma === 'string' ? rows.find((r) => r.firm.id === q.firma) : undefined
  const people = picked ? [...store.posts.values()].filter((p) => p.employer === picked.firm.name).sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true })) : []
  return (
    <Frame>
      <FinHeader current="firme" title={t('fin.firme.title')} departments={accountDepartments(store)} dep={dep} note={t('fin.firme.note')} />
      <Figures
        kpi className="tb-kpis"
        stats={[
          { art: 'building', label: t('fin.tab.firme'), value: num(rows.length) },
          { art: 'report', label: t('fin.tab.contracte'), value: num(rows.reduce((n, r) => n + r.contracts, 0)), detail: lei(rows.reduce((n, r) => n + r.value, 0)) },
          { art: 'people', label: t('fin.firme.col.people'), value: num(rows.reduce((n, r) => n + r.people, 0)) },
        ]}
      />
      <Panel>
      <Table bare>
        <thead>
          <tr>
            <Th>{t('fin.firme.col.firm')}</Th>
            <Th>{t('fin.firme.col.kind')}</Th>
            <Th>{t('fin.firme.col.cui')}</Th>
            <Th>{t('fin.firme.col.contact')}</Th>
            <Th>{t('fin.col.department')}</Th>
            <Th>{t('fin.firme.col.places')}</Th>
            <Th num>{t('fin.firme.col.contracts')}</Th>
            <Th>{t('fin.firme.col.people')}</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.firm.id}>
              <Td role="primary"><span className="font-medium">{r.firm.name}</span></Td>
              <Td role="meta">{t(`fin.kind.${r.firm.kind}` as Key)}</Td>
              <Td role="meta" labelled>{r.firm.cui}</Td>
              <Td role="detail">{r.firm.contact.name}<span className="block text-xs text-ink-3">{r.firm.contact.role}, {r.firm.contact.phone}</span></Td>
              <Td role="meta">{r.department}</Td>
              <Td role="detail" className="text-xs">{r.firm.work_point_ids.slice(0, 3).map((id) => store.workPoints.get(id)?.display_name ?? id).join(', ')}{r.firm.work_point_ids.length > 3 && <> <Badge>{`+${r.firm.work_point_ids.length - 3}`}</Badge></>}</Td>
              <Td num role="meta" labelled>{r.contracts}<span className="ds-wide block whitespace-nowrap text-xs text-ink-3">{lei(r.value)}</span></Td>
              <Td role="meta">{r.people > 0 ? <Link className="ds-link" href={`/consola/firme?firma=${r.firm.id}${dep ? `&dep=${dep}` : ''}`}>{t('fin.firme.posts', { n: r.people })}</Link> : <span className="text-ink-3">{t('fin.firme.nobody')}</span>}</Td>
            </tr>
          ))}
        </tbody>
      </Table>
      </Panel>
      {picked && (
        <Panel title={t('fin.firme.people.title', { firm: picked.firm.name, n: people.length })} sub={t('fin.firme.people.note')}>
          <ul className="grid gap-1 text-sm md:grid-cols-2">
            {people.slice(0, 80).map((p) => (
              <li key={p.id}><Link className="ds-link" href={`/consola/post/${encodeURIComponent(p.id)}`}>{p.holder}</Link><span className="text-ink-3">, {p.title}, {store.workPoints.get(p.work_point_id)?.display_name}</span></li>
            ))}
          </ul>
          {people.length > 80 && <p className="mt-2 text-xs text-ink-3">{t('fin.first', { n: 80, total: people.length })}</p>}
        </Panel>
      )}
      <SeeAlso store={store} pages={['venituri', 'raport', 'logistica']} />
    </Frame>
  )
}

export default function Firme({ searchParams }: PageProps<'/consola/firme'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  )
}
