import { Figures } from '../../../components/console/calm'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { CalmTabs } from '../../../components/console/calm-tabs'
import { FinHeader } from '../../../components/financiar/fin-header'
import { Table, Td, Th } from '../../../components/ui/table'
import { ButtonLink } from '../../../components/ui/button'
import { getT } from '../../../lib/i18n/server'
import type { Key } from '../../../lib/i18n'
import { leiIn } from '../../../lib/fin-page'
import { DEMO_RATES, NIGHT_SUPPLEMENT_PERCENT, payrollDraft, SHIFT_HOURS, totalsByDepartment, totalsByFirm } from '../../../domain/financiar/payroll'
import type { Level } from '../../../domain/structura/types'
import { requireView } from '../../../lib/session'
import { readStore } from '../../../twin/request'
import { Frame, Panel } from '../../../components/console/titanium'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { pageTitle } from '../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Salarizare')
}

async function Content() {
  await connection()
  const store = await readStore()
  await requireView(store, { page: 'harta' })
  const rows = payrollDraft(store)
  const { lang, t } = await getT()
  const formatLei = leiIn(lang)
  const byDepartment = totalsByDepartment(rows)
  const byFirm = totalsByFirm(rows)
  const total = rows.reduce((n, r) => n + r.total, 0)
  return (
    <Frame>
      <FinHeader current="salarizare" title={t('fin.pay.title')} departments={[]} dep="" note={t('fin.pay.note')} badge={t('fin.pay.draft')} action={<ButtonLink href="/consola/salarizare/export" variant="ghost">{t('fin.pay.csv')}</ButtonLink>}>
        <p>
          {t('fin.pay.how.text', { shifts: Object.entries(SHIFT_HOURS).map(([s, h]) => t('fin.pay.shift', { shift: s, hours: h })).join(', '), rates: (Object.keys(DEMO_RATES) as Level[]).map((l) => `${t(`fin.level.${l}` as Key)} ${formatLei(DEMO_RATES[l])}`).join(', '), night: NIGHT_SUPPLEMENT_PERCENT })}
        </p>
      </FinHeader>
      <Figures kpi className="tb-kpis" stats={[
        { art: 'people', label: t('fin.col.people'), value: rows.length },
        { art: 'report', label: lang === 'ro' ? 'Departamente' : 'Departments', value: byDepartment.length },
        { art: 'building', label: lang === 'ro' ? 'Angajatori' : 'Employers', value: byFirm.length },
        { art: 'payment', label: 'Total', value: formatLei(total) },
      ]} />
      <CalmTabs
        label={t('calm.pay.tabs')}
        tabs={[
          { id: 'pe-firma', label: t('fin.pay.byFirm'), body: (
        <Panel>
          <Table bare phoneLimit={10}>
            <thead>
              <tr><Th>{t('fin.pay.col.employer')}</Th><Th num>{t('fin.col.people')}</Th><Th num>{t('fin.col.hours')}</Th><Th num>{t('fin.col.total')}</Th></tr>
            </thead>
            <tbody>
              {byFirm.map((t) => (
                <tr key={t.key}><Td role="primary">{t.name}</Td><Td num role="meta" labelled>{t.people}</Td><Td num role="meta" labelled>{t.hours}</Td><Td num role="value">{formatLei(t.total)}</Td></tr>
              ))}
            </tbody>
          </Table>
        </Panel>
          ) },
          { id: 'pe-departament', label: t('fin.pay.byDepartment'), body: (
        <Panel>
          <Table bare phoneLimit={10} search>
            <thead>
              <tr><Th>{t('fin.col.department')}</Th><Th num>{t('fin.col.people')}</Th><Th num>{t('fin.col.hours')}</Th><Th num>{t('fin.col.total')}</Th></tr>
            </thead>
            <tbody>
              {byDepartment.map((t) => (
                <tr key={t.key}><Td role="primary">{t.name}</Td><Td num role="meta" labelled>{t.people}</Td><Td num role="meta" labelled>{t.hours}</Td><Td num role="value">{formatLei(t.total)}</Td></tr>
              ))}
            </tbody>
          </Table>
        </Panel>
          ) },
        ]}
      />
    </Frame>
  )
}

export default function Salarizare() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content />
    </Suspense>
  )
}
