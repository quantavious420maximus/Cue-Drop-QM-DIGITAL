import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { ActionForm } from '../../../components/financiar/action-form'
import { FinHeader } from '../../../components/financiar/fin-header'
import { Badge } from '../../../components/ui/badge'
import { Figures } from '../../../components/console/calm'
import { stockAt } from '../../../domain/financiar/stock'
import { tr } from '../../../lib/i18n/glossary-pages'
import { getT } from '../../../lib/i18n/server'
import type { Key } from '../../../lib/i18n'
import { requireView } from '../../../lib/session'
import { readStore } from '../../../twin/request'
import { decideRestockAction, requestRestockAction } from './actions'
import { RestockForm } from './forms'
import { Frame, Panel } from '../../../components/console/titanium'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { pageTitle } from '../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Stoc')
}

const pct = (n: number): string => `${Math.round(n * 100)}%`

async function Content({ searchParams }: { searchParams: PageProps<'/consola/stoc'>['searchParams'] }) {
  await connection() // the stock follows the simulated day
  const store = await readStore()
  await requireView(store, { page: 'harta' })
  const q = await searchParams
  const { lang, t } = await getT()
  const now = new Date()
  const places = stockAt(store, now)
  const ro = lang === 'ro'
  const picked = places.find((p) => p.work_point_id === q.loc) ?? places.find((p) => p.low > 0) ?? places[0]
  const open = places.flatMap((p) => p.requests).filter((r) => r.status === 'ceruta')
  return (
    <Frame>
      <FinHeader current="stoc" title={t('fin.stoc.title')} departments={[]} dep="" note={t('fin.stoc.note')} />
      <Figures kpi className="tb-kpis" stats={[
        { art: 'pin', label: t('fin.stoc.places'), value: places.length, href: '#locuri' },
        { art: 'box', label: ro ? 'Sub prag' : 'Below threshold', value: places.reduce((n, p) => n + p.low, 0), detail: ro ? 'Produse cu stoc redus în toate punctele' : 'Low stock items across all locations' },
        { art: 'tasks', label: ro ? 'Cereri în așteptare' : 'Pending requests', value: open.length },
      ]} />
      <div className="orbit-inventory">
        <Panel titleId="locuri" title={t('fin.stoc.places')}>
          <nav className="orbit-places" aria-label={t('fin.stoc.places')}>
            {places.map(p => (
              <Link key={p.work_point_id} href={'/consola/stoc?loc=' + encodeURIComponent(p.work_point_id) + '#detaliu'}
                aria-current={p.work_point_id === picked?.work_point_id ? 'true' : undefined}>
                <span>{p.name}</span>
                <strong>{pct(p.level)}</strong>
                <meter aria-label={t('fin.stoc.col.level')} min={0} max={1} value={p.level} data-low={p.low > 0} />
                {p.low > 0 && <Badge tone="warn">{t('fin.stoc.low', { n: p.low })}</Badge>}
              </Link>
            ))}
            {!places.length && <p className="ds-body">{ro ? 'Niciun punct cu stoc disponibil.' : 'No stock locations available.'}</p>}
          </nav>
        </Panel>
        {picked && (
          <div id="detaliu" className="grid min-w-0 scroll-mt-4 grid-cols-[minmax(0,1fr)] content-start gap-4">
            <Panel title={<>{picked.name}: {pct(picked.level)} <span className="text-sm font-normal text-ink-3">{t('fin.stoc.simulated')}</span></>} sub={t('fin.stoc.units', { list: picked.units.map((u) => `${u.count} × ${tr(lang, u.name.toLowerCase())}`).join(', ') })}>
              <RestockForm key={picked.work_point_id} action={requestRestockAction} place={picked.work_point_id} rows={picked.rows.map((r) => ({ sku: r.sku, name: tr(lang, r.name), unit: tr(lang, r.unit), qty: r.qty, capacity: r.capacity, threshold: r.threshold, low: r.low, per_hour: r.per_hour, minutes_left: r.minutes_left }))} />
            </Panel>
            <Panel level={3} title={t('fin.stoc.req.title', { place: picked.name })}>
              {picked.requests.length === 0 ? (
                <p className="mt-2 text-sm text-ink-3">{t('fin.stoc.req.none')}</p>
              ) : (
                <ul className="mt-2 grid gap-2 text-sm">
                  {picked.requests.map((r) => (
                    <li key={r.id} className="flex flex-wrap items-center gap-2">
                      <span>{r.id}: {r.lines.map((l) => `${l.qty} ${l.sku}`).join(', ')}</span>
                      <Badge tone={r.status === 'aprobata' ? 'success' : r.status === 'refuzata' ? 'error' : 'warn'}>{t(`fin.stoc.req.${r.status}` as Key)}</Badge>
                      <span className="text-xs text-ink-3">{t('fin.stoc.req.decision', { id: r.decision_id })}{r.delivery_at ? t('fin.stoc.req.arrives', { time: r.delivery_at.slice(11, 16) }) : ''}</span>
                      {r.status === 'ceruta' && (
                        <>
                          <ActionForm action={decideRestockAction} fields={{ id: r.id, approve: 'da' }} label={t('fin.stoc.req.approve')} variant="primary" />
                          <ActionForm action={decideRestockAction} fields={{ id: r.id, approve: 'nu' }} label={t('fin.stoc.req.refuse')} />
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {open.length > 0 && <p className="mt-2 text-xs text-ink-3">{t('fin.stoc.req.open', { n: open.length })}</p>}
            </Panel>
          </div>
        )}
      </div>
    </Frame>
  )
}

export default function Stoc({ searchParams }: PageProps<'/consola/stoc'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  )
}
