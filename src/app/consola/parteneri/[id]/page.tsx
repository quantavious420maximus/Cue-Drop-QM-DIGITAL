import '../../../../components/bani/money.css'
import '../../../../components/console/titanium-b.css'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { AutoRefresh } from '../../../../components/bani/auto-refresh'
import { ExportLinks, num as numIn, SourceBadge } from '../../../../components/bani/parts'
import { PrintButton } from '../../../../components/bani/print-button'
import { Breadcrumb, Notice, PageHeader, StatRow } from '../../../../components/ds/page'
import { PageSkeleton } from '../../../../components/ds/skeleton'
import { Table, Td, Th } from '../../../../components/ds/table'
import { partnersView } from '../../../../domain/bani/partners'
import { tablesOf } from '../../../../domain/bani/tables'
import { tr } from '../../../../lib/i18n/glossary-pages'
import { getT } from '../../../../lib/i18n/server'
import { readMoneyStore } from '../../../../lib/money'
import { requireView } from '../../../../lib/session'
import { pageTitle } from '../../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Raport partener')
}

async function Content({ params }: { params: PageProps<'/consola/parteneri/[id]'>['params'] }) {
  await connection()
  const { id: raw } = await params
  const id = decodeURIComponent(raw)
  const now = new Date()
  const store = await readMoneyStore(now)
  await requireView(store, { page: 'bani' }, now)
  const { t, lang } = await getT()
  const num = (n: number | null | undefined): string => numIn(n, lang)
  const na = t('pg.money.na')
  const v = partnersView(store, now)
  const under = t('pg.par.under', { n: v.min_cell })
  const row = v.rows.find((r) => r.id === id)
  if (!row) notFound()
  const tables = tablesOf(store, now, 'parteneri', id).filter((t) => t.slug === `partener-${id}` || t.slug === 'parteneri')
  const quiet = row.now === null && !row.peak && row.average === null
  const max = Math.max(1, ...row.hours.map((h) => h.people ?? 0))
  return (
    <div className="money tb-money" data-testid="partener" data-source={v.source}>
      {v.source === 'live' && <AutoRefresh seconds={15} />}
      <PageHeader
        breadcrumb={<Breadcrumb items={[{ label: t('pg.par.crumb'), href: '/consola/parteneri' }, { label: row.name }]} />}
        title={t('pg.par.d.title', { name: row.name })}
        subtitle={<span className="money-head-tags"><SourceBadge source={v.source} lang={lang} /><span>{t('pg.par.d.sub', { kind: t(row.kind === 'stand' ? 'pg.par.kind.stand' : 'pg.par.kind.magazin'), clock: v.clock })}</span></span>}
        action={<PrintButton />}
      />
      <Notice tone={v.source === 'live' ? 'brand' : 'warn'}>{tr(lang, v.note)}</Notice>
      {quiet ? <Notice data-testid="partener-quiet">{t('pg.par.d.quiet', { n: v.min_cell })}</Notice> : <StatRow
        kpi className="tb-kpis"
        stats={[
          { label: t('pg.par.d.nearNow'), value: row.now === null ? under : num(row.now), detail: row.now === null ? t('pg.par.d.belowShown') : t('pg.par.d.radius', { r: v.radius }) },
          { label: t('pg.par.th.peak'), value: row.peak ? num(row.peak.people) : na, detail: row.peak ? t('pg.par.d.at', { at: row.peak.at }) : undefined },
          { label: t('pg.par.d.avg'), value: row.average === null ? na : num(row.average), detail: t('pg.par.d.avgDetail') },
          { label: t('pg.par.th.peakAt'), value: row.peak ? row.peak.at : na, detail: row.peak ? t('pg.par.d.peakDetail') : undefined },
        ]}
      />}
      <section className="ds-card money-card" aria-label={t('pg.rev.hours.aria')}>
        <h2 className="ds-section-title">{t('pg.rev.hours.aria')}</h2>
        {row.hours.length === 0 ? <p className="ds-subtitle">{t('pg.par.d.noHours')}</p> : row.hours.every((h) => h.people === null) ? <p className="ds-subtitle">{t('pg.par.d.hoursQuiet', { hours: row.hours.length, n: v.min_cell })}</p> : (
          <Table bare>
            <thead>
              <tr><Th>{t('pg.rev.th.hour')}</Th><Th num>{t('pg.par.d.th.people')}</Th><Th>{t('pg.par.d.th.vsPeak')}</Th></tr>
            </thead>
            <tbody>
              {row.hours.map((h) => (
                <tr key={h.hour}>
                  <Td role="primary">{h.label}</Td>
                  <Td num role="value">{h.people === null ? under : num(h.people)}</Td>
                  <Td><span className="money-bar-a" style={{ display: 'inline-block', height: '0.5rem', width: `${((h.people ?? 0) / max) * 100}%` }} aria-hidden="true" /></Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </section>
      <ExportLinks page="parteneri" tables={tables} query={`?partener=${encodeURIComponent(id)}`} lang={lang} />
    </div>
  )
}

export default function Partener({ params }: PageProps<'/consola/parteneri/[id]'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content params={params} />
    </Suspense>
  )
}
