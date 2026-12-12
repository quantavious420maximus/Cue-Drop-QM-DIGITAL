import { connection } from 'next/server'
import { Suspense } from 'react'
import { DecisionRecord } from '../../../components/harta/decision-card'
import { Button } from '../../../components/ui/button'
import { field } from '../../../components/ui/field'
import { decisionsOf } from '../../../domain/structura/decisions'
import { decisionRow } from '../../../domain/structura/decision-view'
import { requireView } from '../../../lib/session'
import { readStore } from '../../../twin/request'
import { DecideForm, ProposeForm, SupersedeForm } from './forms'
import { Intro, PageHeader, StatRow, type Stat } from '../../../components/ds/page'
import { ButtonLink } from '../../../components/ds/button'
import '../../../components/control/acum.css'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { getT } from '../../../lib/i18n/server'
import { pageTitle } from '../../../lib/i18n/titles'


export async function generateMetadata() {
  return pageTitle('Decizii')
}

const one = (v: string | string[] | undefined): string | undefined => (typeof v === 'string' && v !== '' ? v : undefined)

async function Content({ searchParams }: { searchParams: PageProps<'/consola/decizii'>['searchParams'] }) {
  await connection() // decisions are written at runtime
  const store = await readStore()
  await requireView(store, { page: 'harta' })
  const params = await searchParams
  const filter = { department_id: one(params.dep), work_point_id: one(params.punct), post_id: one(params.post) }
  const rows = decisionsOf(store, { ...filter, limit: 100 }).map((d) => decisionRow(store, d))
  const departments = [...store.departments.values()].sort((a, b) => a.code.localeCompare(b.code))
  const points = [...store.workPoints.values()]
  const { lang, t } = await getT()
  const filtered = Boolean(filter.department_id || filter.work_point_id || filter.post_id)
  const waiting = rows.filter((r) => r.decision.decided_at === null).length
  const replaced = rows.filter((r) => r.superseded_by_id !== null).length
  const kpis: Stat[] = [
    { art: 'report', label: t('tda.dec.shown'), value: rows.length },
    { art: 'refund', label: t('tda.dec.waiting'), value: waiting },
    { art: 'check', label: t('tda.dec.taken'), value: rows.length - waiting - replaced },
    { art: 'tasks', label: t('tda.dec.replaced'), value: replaced },
  ]
  return (
    <>
      <div data-testid="decizii-kpis"><StatRow kpi stats={kpis} /></div>

      <div className="ac-cols" data-side="wide">
        <section aria-label={t('post.decisions')} className="ac-panel">
          <div className="ac-panel-head">
            <div>
              <h2 className="ds-section-title">{t('post.decisions')}</h2>
            </div>
          </div>
          <details className="ds-how px-[1.1rem] pb-3" open={filtered}>
            <summary>{t('dec.filter')}</summary>
          <form method="get" className="ac-filter" role="search">
              <label className="grid gap-1 text-sm">
                <span className="text-ink-3">{t('post.department')}</span>
                <select name="dep" defaultValue={filter.department_id ?? ''} className={field}>
                  <option value="">{t('dec.all')}</option>
                  {departments.map((d) => <option key={d.id} value={d.id}>{d.code} · {d.name}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-sm">
                <span className="text-ink-3">{t('post.place')}</span>
                <select name="punct" defaultValue={filter.work_point_id ?? ''} className={field}>
                  <option value="">{t('dec.all')}</option>
                  {points.map((w) => <option key={w.id} value={w.id}>{w.display_name}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-sm">
                <span className="text-ink-3">{t('dec.f.post')}</span>
                <input name="post" defaultValue={filter.post_id ?? ''} className={field} />
              </label>
              <div className="flex items-end"><Button type="submit" variant="ghost">{t('dec.filter')}</Button></div>
            </form>
          </details>
          {rows.length === 0 ? <p className="ac-quiet px-[1.1rem] pb-4">{filtered ? t('dec.none.filtered') : t('dec.none')}</p> : null}
          {rows.map((row) => (
            <DecisionRecord key={row.decision.id} row={row} lang={lang}>
              {row.decision.decided_at === null ? (
                <div className="dec-review">
                  <h3 className="ds-title">{t('dec.decide')}</h3>
                  <DecideForm id={row.decision.id} options={row.decision.options.map((o) => o.label)} />
                </div>
              ) : row.superseded_by_id === null ? (
                <details className="dec-review">
                  <summary>{t('dec.supersede')}</summary>
                  <div className="mt-3"><SupersedeForm id={row.decision.id} options={row.decision.options.map((o) => o.label)} /></div>
                </details>
              ) : null}
            </DecisionRecord>
          ))}
        </section>

        <aside className="ac-panel ac-side" aria-labelledby="propune">
          <div className="ac-panel-head">
            <div>
              <h2 id="propune" className="ds-section-title">{t('dec.propose')}</h2>
              <p className="ac-panel-sub">{t('tda.dec.proposeSub')}</p>
            </div>
          </div>
          <div className="ac-panel-body">
            <ProposeForm workPoints={points.map((w) => ({ id: w.id, name: w.display_name }))} post={filter.post_id ?? ''} />
          </div>
        </aside>
      </div>
    </>
  )
}

export default async function Decizii({ searchParams }: PageProps<'/consola/decizii'>) {
  const { t } = await getT()
  return (
    <div className="ac-page">
      <PageHeader title={t('dec.title')} subtitle={<Intro text={t('dec.subtitle')} more={t('calm.about')}><p>{t('dec.intro')}</p></Intro>} action={<ButtonLink variant="secondary" href="/control">{t('ctl.title')}</ButtonLink>} />
      <Suspense fallback={<PageSkeleton />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </div>
  )
}
