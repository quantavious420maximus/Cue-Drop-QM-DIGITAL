import '../../../components/bani/money.css'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { ExportLinks, lei as leiIn, num as numIn, SourceBadge } from '../../../components/bani/parts'
import { PrintButton } from '../../../components/bani/print-button'
import { ReportSummary } from '../../../components/bani/report-summary'
import { How, PageHeader, SectionTitle } from '../../../components/ds/page'
import { Figures, SeeAlso } from '../../../components/console/calm'
import { CalmTabs } from '../../../components/console/calm-tabs'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { Table, Td, Th } from '../../../components/ds/table'
import { lessonsOf, templateReport, whyMissing } from '../../../domain/bani/report'
import { takeReportSnapshot } from '../../../domain/bani/report-snapshot'
import { revenueView } from '../../../domain/bani/revenue'
import { tablesOf } from '../../../domain/bani/tables'
import { tr } from '../../../lib/i18n/glossary-pages'
import { localeOf } from '../../../lib/i18n/lang'
import { getT } from '../../../lib/i18n/server'
import { readMoneyStore } from '../../../lib/money'
import { requireView } from '../../../lib/session'
import { pageTitle } from '../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Raport')
}

const STATE = { incheiata: 'pg.rep.state.incheiata', in_curs: 'pg.rep.state.in_curs', urmeaza: 'pg.rep.state.urmeaza' } as const

async function Content() {
  await connection()
  const now = new Date()
  const store = await readMoneyStore(now)
  await requireView(store, { page: 'bani' }, now)
  const { t, lang } = await getT()
  const lei = (b: number | null | undefined): string => leiIn(b, lang)
  const num = (n: number | null | undefined): string => numIn(n, lang)
  // one reading of the store at one instant: every figure below and the summary come out of `snap`, never out of a second reading
  const snap = await takeReportSnapshot(store, now, revenueView(store, now))
  const f = snap.facts
  const money = snap.money
  const takenAt = new Intl.DateTimeFormat(localeOf(lang), { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: 'Europe/Bucharest' }).format(now)
  const tables = tablesOf(store, now, 'raport')
  const sim = f.source === 'simulator'
  const lessons = lang === 'ro' ? f.lessons : lessonsOf(f, lang)
  return (
    <div className="money tb-money" data-testid="raport" data-source={f.source} data-snapshot-at={snap.taken_at}>
      <PageHeader section title={t('pg.rep.title')} subtitle={<span className="money-head-tags"><SourceBadge source={f.source} lang={lang} /><span>{t('pg.rep.sub', { day: tr(lang, f.day), clock: f.clock })}</span></span>} action={<PrintButton />} />
      <How label={t('tb.about')}><p>{t(sim ? 'pg.rep.notice.sim' : 'pg.rep.notice.live')}</p><p>{t('pg.rep.snapshot.how')}</p></How>
      <p className="ds-subtitle" data-testid="raport-instantaneu" title={t('pg.rep.snapshot.how')}><time dateTime={snap.taken_at}>{t('pg.rep.snapshot', { at: takenAt })}</time></p>

      <Figures
        kpi className="tb-kpis"
        stats={[
          { art: 'people', label: t('pg.rep.st.entered'), value: num(f.attendance.total_entered), detail: f.attendance.busiest_day ? t('pg.rep.st.busiest', { d: tr(lang, f.attendance.busiest_day) }) : undefined },
          { art: 'shield', label: t('pg.rep.st.issues'), value: num(f.issues.total), detail: t('pg.rep.st.issuesDetail', { r: num(f.issues.resolved), o: num(f.issues.open) }) },
          { art: 'refund', label: t('pg.rep.st.firstAction'), value: f.issues.average_minutes_to_first_action === null ? t(whyMissing(f, 'first_action')) : t('pg.adv.minutes', { n: num(f.issues.average_minutes_to_first_action) }), detail: t('pg.rep.st.avg') },
          { art: 'payment', label: t('pg.rep.st.taken'), value: lei(money.spend), detail: t(sim ? 'pg.rep.st.paymentsSim' : 'pg.rep.st.payments', { n: num(f.revenue.payments) }) },
        ]}
      />

      <ReportSummary localText={templateReport(f, lang)} simulated={sim} snapshot={{ taken_at: snap.taken_at, digest: snap.digest }} />

      <section className="ds-card money-card" aria-label={t('pg.rep.lessons')}>
        <SectionTitle>{t('pg.rep.lessons')}</SectionTitle>
        {lessons.length === 0 ? <p className="ds-subtitle">{t('pg.rep.lessons.none')}</p> : <ul className="money-lessons">{lessons.map((l) => <li key={l}>{l}</li>)}</ul>}
      </section>
      <CalmTabs
        label={t('calm.rep.tabs')}
        tabs={[
          { id: 'prezenta', label: t('pg.rep.att'), body: (
      <section className="ds-card money-card" aria-label={t('pg.rep.att')}>
        <SectionTitle>{t('pg.rep.att')}</SectionTitle>
        <Table bare>
          <thead>
            <tr><Th>{t('pg.rev.th.day')}</Th><Th num>{t('pg.rep.st.entered')}</Th><Th num>{t('pg.rep.th.peakInside')}</Th><Th>{t('pg.rep.th.at')}</Th><Th>{t('pg.rep.th.fullest')}</Th><Th>{t('pg.rep.th.queue')}</Th></tr>
          </thead>
          <tbody>
            {f.attendance.days.map((d) => (
              <tr key={d.label}>
                <Td>{tr(lang, d.label)} <span className="text-ink-3">({t(STATE[d.state])})</span></Td>
                <Td num>{num(d.entered)}</Td>
                <Td num>{num(d.peak_inside)}</Td>
                <Td>{d.peak_inside_at || t(whyMissing(f, 'peak'))}</Td>
                <Td>{d.peak_fill ? t('pg.rep.fill', { place: d.peak_fill.place, pct: d.peak_fill.pct, at: d.peak_fill.at }) : t(whyMissing(f, 'peak'))}</Td>
                <Td>{d.longest_queue ? t('pg.rep.queueAt', { n: num(d.longest_queue.people), place: d.longest_queue.place, at: d.longest_queue.at }) : t('pg.rep.noQueue')}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </section>
          ) },
          { id: 'probleme', label: t('pg.rep.issues'), body: (
        <section className="ds-card money-card" aria-label={t('pg.rep.issues')}>
          <SectionTitle>{t('pg.rep.issues')}</SectionTitle>
          <dl className="money-figures">
            <div><dt>{t('pg.rep.dl.issues')}</dt><dd>{num(f.issues.total)}</dd></div>
            <div><dt>{t('pg.rep.dl.toResolve')}</dt><dd>{f.issues.average_minutes_to_resolve === null ? t(whyMissing(f, 'resolve')) : num(f.issues.average_minutes_to_resolve)}</dd></div>
            <div><dt>{t('pg.rep.dl.toFirst')}</dt><dd>{f.issues.average_minutes_to_first_action === null ? t(whyMissing(f, 'first_action')) : num(f.issues.average_minutes_to_first_action)}</dd></div>
            <div><dt>{t('pg.rep.dl.requests')}</dt><dd>{num(f.dispatch.requests)}</dd></div>
            <div><dt>{t('pg.rep.dl.real')}</dt><dd>{num(f.dispatch.answered_real)}</dd></div>
            <div><dt>{t('pg.rep.dl.simulated')}</dt><dd>{num(f.dispatch.simulated)}</dd></div>
            <div><dt>{t('pg.rep.dl.noAnswer')}</dt><dd>{num(f.dispatch.no_answer)}</dd></div>
            <div><dt>{t('pg.rep.dl.median')}</dt><dd>{f.dispatch.median_seconds_real === null ? t(whyMissing(f, 'median_answer')) : t('pg.rep.seconds', { n: num(f.dispatch.median_seconds_real) })}</dd></div>
          </dl>
          {f.issues.worst && <p className="ds-subtitle">{t('pg.rep.worst', { kind: tr(lang, f.issues.worst.kind), place: f.issues.worst.place, n: num(f.issues.worst.minutes) })}</p>}
        </section>
          ) },
          { id: 'incasari', label: t('pg.rep.revenue'), body: (
        <section className="ds-card money-card" aria-label={t('pg.rep.revenue')}>
          <SectionTitle>{t('pg.rep.revenue')}</SectionTitle>
          <dl className="money-figures">
            <div><dt>{t('pg.rep.dl.spend')}</dt><dd>{lei(money.spend)}</dd></div>
            <div><dt>{t('pg.rev.st.topup')}</dt><dd>{money.topup === null ? t(whyMissing(f, 'topup')) : lei(money.topup)}</dd></div>
            <div><dt>{t('pg.rev.st.basket')}</dt><dd>{money.basket === null ? t(whyMissing(f, 'basket')) : lei(money.basket)}</dd></div>
            <div><dt>{t('pg.rep.dl.tickets')}</dt><dd>{lei(money.tickets)}</dd></div>
            <div><dt>{t('pg.rep.dl.bestPlace')}</dt><dd>{f.revenue.best_place ?? t(whyMissing(f, 'best_place'))}</dd></div>
            <div><dt>{t('pg.rep.dl.topProduct')}</dt><dd>{f.revenue.top_product ? tr(lang, f.revenue.top_product) : t(whyMissing(f, 'top_product'))}</dd></div>
          </dl>
        </section>
          ) },
        ]}
      />
      <details className="tb-more no-print">
        <summary>{t('tb.exports')}</summary>
        <ExportLinks page="raport" tables={tables} lang={lang} />
      </details>
      <SeeAlso store={store} pages={['venituri', 'parteneri', 'firme']} />
    </div>
  )
}

export default function Raport() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content />
    </Suspense>
  )
}
