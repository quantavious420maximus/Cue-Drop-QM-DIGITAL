import '../../../components/bani/money.css'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { AdviceCard } from '../../../components/bani/advice-card'
import { AutoRefresh } from '../../../components/bani/auto-refresh'
import { ExportLinks, HourBars, Legend, lei as leiIn, num as numIn, SourceBadge } from '../../../components/bani/parts'
import { EmptyState } from '../../../components/ds/empty-state'
import { How, PageHeader, SectionTitle } from '../../../components/ds/page'
import { Figures, SeeAlso } from '../../../components/console/calm'
import { CalmTabs } from '../../../components/console/calm-tabs'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { Table, Td, Th } from '../../../components/ds/table'
import { adviceAt } from '../../../domain/bani/advice'
import { revenueView } from '../../../domain/bani/revenue'
import { tablesOf } from '../../../domain/bani/tables'
import { tr } from '../../../lib/i18n/glossary-pages'
import { getT } from '../../../lib/i18n/server'
import { readMoneyStore } from '../../../lib/money'
import { requireView } from '../../../lib/session'
import { pageTitle } from '../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Venituri')
}

async function Content() {
  await connection() // the money follows the day
  const now = new Date()
  const store = await readMoneyStore(now)
  await requireView(store, { page: 'bani' }, now)
  const { t, lang } = await getT()
  const lei = (b: number | null | undefined): string => leiIn(b, lang)
  const num = (n: number | null | undefined): string => numIn(n, lang)
  const na = t('pg.money.na')
  const v = revenueView(store, now)
  const advice = adviceAt(store, now, lang)
  const tables = tablesOf(store, now, 'venituri')
  const live = v.source === 'live'
  const c = v.compare
  const delta = c?.same_hour.delta_pct ?? null
  return (
    <div className="money tb-money" data-testid="venituri" data-source={v.source}>
      {live && <AutoRefresh seconds={15} />}
      <PageHeader
        title={t('pg.rev.title')}
        subtitle={<span className="money-head-tags"><SourceBadge source={v.source} lang={lang} /><span>{t('pg.rev.at', { day: tr(lang, v.day_label), clock: v.clock })}</span></span>}
      />
      <How label={t('tb.about')} data-testid="source-note"><p>{tr(lang, v.note)}</p></How>
      {v.no_data && <EmptyState title={t('pg.rev.empty.title')} subtitle={t('pg.rev.empty.body')} />}

      <div data-tour="revenue">
        <Figures
          kpi className="tb-kpis"
          stats={[
            { art: 'chart', label: t(live ? 'pg.rev.st.spendLive' : 'pg.rev.st.spendSim'), value: lei(v.totals.spend), detail: t('pg.rev.st.spendDetail', { bars: lei(v.totals.bars), stands: lei(v.totals.stands) }) },
            { art: 'payment', label: t('pg.rev.st.payments'), value: num(v.totals.payments), detail: t('calm.rev.payments.d', { basket: v.totals.basket === null ? na : lei(v.totals.basket) }) },
            { art: 'box', label: t('pg.rev.st.topup'), value: v.totals.topup === null ? na : lei(v.totals.topup), detail: t(v.totals.topup === null ? 'pg.rev.st.topupLive' : 'pg.rev.st.topupSim') },
            { art: 'ticket', label: t('pg.rev.st.tickets'), value: lei(v.tickets.total), detail: t('pg.rev.st.ticketsDetail', { n: num(v.tickets.orders) }) },
          ]}
        />
      </div>

      <section aria-label={t('pg.rev.advice')} id="recomandari" className="grid scroll-mt-4 gap-3" data-testid="advice-list">
        <SectionTitle title={t('pg.rev.advice.note')}>{t('pg.rev.advice')}</SectionTitle>
        {advice.length === 0 ? <p className="ds-body" data-testid="advice-empty"><span className="ds-title">{t('pg.rev.advice.none')}</span> {t('pg.rev.advice.noneBody')}</p> : (
          <div className="money-grid">{advice.map((a) => <AdviceCard key={a.id} advice={a} lang={lang} />)}</div>
        )}
      </section>

      <CalmTabs
        label={t('calm.rev.tabs')}
        tabs={[
          { id: 'ore', label: t('calm.rev.tab.hours'), body: (
      <section className="ds-card money-card" aria-label={t('pg.rev.hours.aria')}>
        <SectionTitle>{t('pg.rev.hours.title')} <SourceBadge source={v.source} lang={lang} /></SectionTitle>
        <HourBars rows={v.hours} lang={lang} />
        <Legend lang={lang} />
        <Table bare>
          <thead>
            <tr><Th>{t('pg.rev.th.hour')}</Th><Th num>{t('pg.money.bars')}</Th><Th num>{t('pg.money.stands')}</Th><Th num>{t('pg.rev.st.topup')}</Th><Th num>{t('pg.rev.st.payments')}</Th></tr>
          </thead>
          <tbody>
            {v.hours.map((h) => (
              <tr key={h.hour}><Td role="primary">{h.label}</Td><Td num role="meta" labelled>{lei(h.bars)}</Td><Td num role="meta" labelled>{lei(h.stands)}</Td><Td num role="meta" labelled>{h.topup === null ? na : lei(h.topup)}</Td><Td num role="meta" labelled>{num(h.payments)}</Td></tr>
            ))}
          </tbody>
        </Table>
      </section>
          ) },
          { id: 'zile', label: t('pg.rev.days'), body: (
            <>
      {c && (
        <section className="ds-card money-card" aria-label={t('pg.rev.cmp.aria')} data-testid="compare">
          <SectionTitle>{t('pg.rev.cmp.title', { label: tr(lang, c.previous_label) })}</SectionTitle>
          <p className="ds-stat-value">
            {delta === null ? t('pg.rev.cmp.none') : <span className="money-delta" data-up={delta >= 0}>{delta >= 0 ? '+' : ''}{delta}%</span>}
          </p>
          <p className="ds-subtitle">{t('pg.rev.cmp.same', { today: lei(c.same_hour.today), prev: lei(c.same_hour.previous) })}</p>
          <p className="ds-body">{c.previous_full === null ? t('pg.rev.cmp.noPrev') : t('pg.rev.cmp.full', { v: lei(c.previous_full) })}</p>
        </section>
      )}
        <section className="ds-card money-card" aria-label={t('pg.rev.days')}>
          <SectionTitle>{t('pg.rev.days')}</SectionTitle>
          <Table bare>
            <thead>
              <tr><Th>{t('pg.rev.th.day')}</Th><Th num>{t('pg.rev.th.barsStands')}</Th><Th num>{t('pg.rev.st.topup')}</Th><Th num>{t('pg.rev.th.basket')}</Th></tr>
            </thead>
            <tbody>
              {v.days.map((d) => (
                <tr key={d.id}><Td role="primary">{tr(lang, d.label)}{d.state === 'in_curs' ? ` (${t('pg.rev.day.now')})` : d.state === 'urmeaza' ? ` (${t('pg.rev.day.next')})` : ''}</Td><Td num role="value">{lei(d.bars + d.stands)}</Td><Td num role="meta" labelled>{d.topup === null ? na : lei(d.topup)}</Td><Td num role="meta" labelled>{lei(d.basket)}</Td></tr>
              ))}
            </tbody>
          </Table>
        </section>
            </>
          ) },
          { id: 'locuri', label: t('calm.rev.tab.places'), body: (
        <section className="ds-card money-card" aria-label={t('pg.rev.places.aria')}>
          <SectionTitle>{t('pg.rev.places')}</SectionTitle>
          {v.places.length === 0 ? <p className="ds-subtitle">{t('pg.rev.places.none')}</p> : (
            <Table bare>
              <thead>
                <tr><Th>{t('pg.rev.th.place')}</Th><Th num>{t('pg.rev.th.taken')}</Th><Th num>{t('pg.rev.st.payments')}</Th></tr>
              </thead>
              <tbody>
                {v.places.slice(0, 8).map((p) => <tr key={p.id}><Td role="primary">{p.name}</Td><Td num role="value">{lei(p.bani)}</Td><Td num role="meta" labelled>{num(p.payments)}</Td></tr>)}
              </tbody>
            </Table>
          )}
        </section>
          ) },
          { id: 'produse', label: t('calm.rev.tab.products'), body: (
        <section className="ds-card money-card" aria-label={t('pg.rev.products.aria')}>
          <SectionTitle>{t('pg.rev.products')}</SectionTitle>
          {v.products.length === 0 ? <p className="ds-subtitle">{t('pg.rev.products.none')}</p> : (
            <Table bare>
              <thead>
                <tr><Th>{t('pg.rev.th.product')}</Th><Th num>{t('pg.rev.th.units')}</Th><Th num>{t('pg.rev.th.share')}</Th></tr>
              </thead>
              <tbody>
                {v.products.map((p) => <tr key={p.name}><Td role="primary">{tr(lang, p.name)}</Td><Td num role="value">{num(p.units)}</Td><Td num role="meta" labelled>{Math.round(p.share * 100)}%</Td></tr>)}
              </tbody>
            </Table>
          )}
          <p className="ds-subtitle">{t('pg.rev.products.note')}</p>
        </section>
          ) },
          { id: 'bilete', label: t('pg.rev.st.tickets'), body: (
        <section className="ds-card money-card" aria-label={t('pg.rev.st.tickets')}>
          <SectionTitle>{t('pg.rev.tickets')}</SectionTitle>
          <p className="ds-stat-value">{lei(v.tickets.total)}</p>
          <p className="ds-subtitle">{t('pg.rev.tickets.sub', { n: num(v.tickets.orders), avg: lei(v.tickets.average) })}</p>
          <Table bare>
            <thead>
              <tr><Th>{t('pg.rev.th.saleDay')}</Th><Th num>{t('pg.rev.th.orders')}</Th><Th num>{t('pg.rev.th.value')}</Th></tr>
            </thead>
            <tbody>
              {v.tickets.by_day.slice(0, 6).map((t) => <tr key={t.day}><Td role="primary">{t.day}</Td><Td num role="meta" labelled>{num(t.orders)}</Td><Td num role="value">{lei(t.bani)}</Td></tr>)}
            </tbody>
          </Table>
        </section>
          ) },
        ]}
      />
      <details className="tb-more no-print">
        <summary>{t('tb.exports')}</summary>
        <ExportLinks page="venituri" tables={tables} lang={lang} />
      </details>
      <SeeAlso store={store} pages={['parteneri', 'raport', 'firme', 'logistica']} />
    </div>
  )
}

export default function Venituri() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content />
    </Suspense>
  )
}
