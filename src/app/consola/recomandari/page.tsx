import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Badge } from '../../../components/ui/badge'
import { Table, Td, Th } from '../../../components/ui/table'
import { blockedGaps } from '../../../domain/recomandari/offers'
import { getPriorities } from '../../../domain/recomandari/priorities'
import { offerStats, unsoldStock } from '../../../domain/recomandari/stats'
import { getT } from '../../../lib/i18n/server'
import type { Key } from '../../../lib/i18n'
import { readStore } from '../../../twin/request'
import { PrioritiesForm } from './forms'
import { Intro, Notice, PageHeader } from '../../../components/ds/page'
import { FigureRow, HeadActions, Panel, Workspace } from '../../../components/studio/workspace'
import { Fold } from '../../../components/ds/calm'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { pageTitle } from '../../../lib/i18n/titles'





export async function generateMetadata() {
  return pageTitle('Recomandări')
}


async function Content() {
  await connection() // offers and stock change at runtime
  const store = await readStore()
  const now = new Date()
  const stats = offerStats(store, new Date(0))
  const unsold = unsoldStock(store)
  const blocked = blockedGaps(store, now)
  const { t } = await getT()
  const gap = (g: string): string => t(`fin.rec.gap.${g}` as Key)
  const priorities = getPriorities(store)

  const sum = (pick: (s: (typeof stats)[number]) => number): number => stats.reduce((n, s) => n + pick(s), 0)

  return (
    <div className="grid gap-3">
      {blocked.map((b) => (
        <Notice key={b.gap} tone="warn" role="status">
          <p className="font-semibold">{t('fin.rec.blocked', { gap: gap(b.gap) })}</p>
          <p>
            {t('fin.rec.blocked.text', { key: b.key, values: b.values.join(t('fin.rec.and')) })}{' '}
            <Link className="ds-link" href="/consola/juridic">{t('fin.rec.blocked.link')}</Link>.
          </p>
        </Notice>
      ))}

      <FigureRow
        figures={[
          { art: 'chart', label: t('tc.rec.activeGaps'), value: priorities.filter((p) => p.active).length, href: '#prioritati' },
          { art: 'people', label: t('fin.rec.col.shown'), value: sum((s) => s.shown), href: '#oferte' },
          { art: 'check', label: t('fin.rec.col.accepted'), value: sum((s) => s.accepted), href: '#oferte' },
          { art: 'ticket', label: t('fin.rec.unsold'), value: unsold.length, href: '#stoc' },
        ]}
      />

      <Workspace>
        <Panel titleId="prioritati" title={t('fin.rec.priorities')}>
          <PrioritiesForm priorities={priorities} blocked={blocked.map((b) => b.gap)} />
        </Panel>

        <Fold titleId="oferte" title={t('fin.rec.offers')} meta={sum((x) => x.shown)}>
          <p className="ds-panel-sub mb-3">{t('fin.rec.offers.note')}</p>
          <Table bare>
            <thead>
              <tr><Th>{t('fin.rec.col.gap')}</Th><Th num>{t('fin.rec.col.shown')}</Th><Th num>{t('fin.rec.col.accepted')}</Th><Th num>{t('fin.rec.col.declined')}</Th></tr>
            </thead>
            <tbody>
              {stats.map((s) => (
                <tr key={s.gap}>
                  <Td role="primary">{gap(s.gap)}</Td>
                  <Td num role="meta" labelled data-zero={s.shown === 0 ? '' : undefined}>{s.shown}</Td>
                  <Td num role="meta" labelled data-zero={s.accepted === 0 ? '' : undefined}>{s.accepted}</Td>
                  <Td num role="meta" labelled data-zero={s.declined === 0 ? '' : undefined}>{s.declined}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Fold>

        <Fold titleId="stoc" title={t('fin.rec.unsold')} meta={unsold.length}>
          <p className="ds-panel-sub mb-3">{t('fin.rec.unsold.note')}</p>
          {unsold.length === 0 ? (
            <p className="text-sm text-ink-3">{t('fin.rec.unsold.none')}</p>
          ) : (
            <Table bare>
              <thead>
                <tr><Th>{t('fin.rec.col.item')}</Th><Th>{t('fin.rec.col.gap')}</Th><Th>{t('fin.rec.col.stock')}</Th><Th>{t('fin.rec.col.fans')}</Th></tr>
              </thead>
              <tbody>
                {unsold.map((r) => (
                  <tr key={r.key}>
                    <Td>{r.title}</Td>
                    <Td>{gap(r.gap)}</Td>
                    <Td>
                      <span className="font-semibold">{r.stock}</span>{' '}
                      <Badge tone={r.stock_kind === 'real' ? 'neutral' : 'warn'}>{t(`fin.rec.stock.${r.stock_kind ?? 'none'}` as Key)}</Badge>
                    </Td>
                    <Td className="font-semibold">{r.fans_with_gap}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Fold>
      </Workspace>
    </div>
  )
}

export default async function Recomandari() {
  const { t } = await getT()
  return (
    <div>
      <PageHeader section
        title={t('fin.rec.title')}
        subtitle={<Intro text={t('fin.rec.sub')} more={t('calm.about')}><p>{t('fin.rec.subtitle')}</p></Intro>}
        action={<HeadActions />}
      />
      <Suspense fallback={<PageSkeleton />}>
        <Content />
      </Suspense>
    </div>
  )
}
