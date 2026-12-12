import '../../../components/bani/money.css'
import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { AutoRefresh } from '../../../components/bani/auto-refresh'
import { ExportLinks, num as numIn, SourceBadge } from '../../../components/bani/parts'
import { How, Notice, PageHeader } from '../../../components/ds/page'
import { Figures, SeeAlso } from '../../../components/console/calm'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { Table, Td, Th } from '../../../components/ds/table'
import { partnersView } from '../../../domain/bani/partners'
import { tablesOf } from '../../../domain/bani/tables'
import { tr } from '../../../lib/i18n/glossary-pages'
import { getT } from '../../../lib/i18n/server'
import { readMoneyStore } from '../../../lib/money'
import { requireView } from '../../../lib/session'
import { pageTitle } from '../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Parteneri')
}

async function Content() {
  await connection()
  const now = new Date()
  const store = await readMoneyStore(now)
  await requireView(store, { page: 'bani' }, now)
  const { t, lang } = await getT()
  const num = (n: number | null | undefined): string => numIn(n, lang)
  const na = t('pg.money.na')
  const v = partnersView(store, now)
  const tables = tablesOf(store, now, 'parteneri')
  const top = [...v.rows].filter((r) => r.now !== null).sort((a, b) => (b.now ?? 0) - (a.now ?? 0))[0]
  const shown = v.rows.filter((r) => r.now !== null)
  // no place has a figure that may be shown: one sentence says so, and the list keeps only the names (each still opens its report)
  const quiet = v.rows.length > 0 && v.rows.every((r) => r.now === null && !r.peak && r.average === null)
  return (
    <div className="money tb-money" data-testid="parteneri" data-source={v.source}>
      {v.source === 'live' && <AutoRefresh seconds={15} />}
      <PageHeader section title={t('pg.par.title')} subtitle={<span className="money-head-tags"><SourceBadge source={v.source} lang={lang} /><span>{t('pg.par.sub', { clock: v.clock })}</span></span>} />
      <How label={t('tb.about')}><p>{tr(lang, v.note)}</p><p>{t('pg.par.note', { r: v.radius })}</p></How>
      <Figures
        kpi className="tb-kpis"
        stats={[
          { art: 'pin' as const, label: t('pg.par.st.places'), value: num(v.rows.length), detail: t('pg.par.st.placesDetail') },
          { art: 'chart' as const, label: t('pg.par.st.shown'), value: num(shown.length), detail: t('pg.par.st.shownDetail', { n: v.min_cell }) },
          ...(top ? [{ art: 'building' as const, label: t('pg.par.st.top'), value: top.name, detail: t('pg.par.st.topDetail', { n: num(top.now) }) }] : []),
        ]}
      />
      <section className="ds-card money-card" aria-label={t('pg.par.aria')}>
        {quiet && <Notice data-testid="parteneri-quiet">{t('pg.par.quiet', { places: num(v.rows.length), n: v.min_cell })}</Notice>}
        <Table bare>
          <thead>
            <tr><Th>{t('pg.rev.th.place')}</Th>{!quiet && <><Th num>{t('pg.par.th.now')}</Th><Th num>{t('pg.par.th.peak')}</Th><Th>{t('pg.par.th.peakAt')}</Th><Th num>{t('pg.par.th.avg')}</Th></>}</tr>
          </thead>
          <tbody>
            {v.rows.map((r) => (
              <tr key={r.id}>
                <Td role="primary"><Link className="ds-link" href={`/consola/parteneri/${encodeURIComponent(r.id)}`}>{r.name}</Link></Td>
                {!quiet && (
                  <>
                    <Td num role="value">{r.now === null ? t('pg.par.under', { n: v.min_cell }) : num(r.now)}</Td>
                    <Td num role="meta" labelled>{r.peak ? num(r.peak.people) : na}</Td>
                    <Td role="meta" labelled>{r.peak?.at ?? na}</Td>
                    <Td num role="meta" labelled>{r.average === null ? na : num(r.average)}</Td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </Table>
      </section>
      <details className="tb-more no-print">
        <summary>{t('tb.exports')}</summary>
        <ExportLinks page="parteneri" tables={tables} lang={lang} />
      </details>
      <SeeAlso store={store} pages={['venituri', 'raport', 'firme']} />
    </div>
  )
}

export default function Parteneri() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content />
    </Suspense>
  )
}
