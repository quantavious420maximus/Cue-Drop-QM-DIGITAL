import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Badge } from '../../../components/ui/badge'
import { Button } from '../../../components/ui/button'
import { Table, Td, Th } from '../../../components/ui/table'
import { sentNotices } from '../../../domain/logistica/notify'
import { showSlotTime } from '../../../domain/logistica/time'
import { allCases, intentCounts, openCases } from '../../../domain/suport/cases'
import { showDate } from '../../../domain/suport/templates'
import { getT } from '../../../lib/i18n/server'
import { formatDate } from '../../../lib/i18n/lang'
import { tr } from '../../../lib/i18n/glossary-pages'
import type { Key } from '../../../lib/i18n'
import { readStore } from '../../../twin/request'
import { closeCaseAction } from './actions'
import { Intro, PageHeader } from '../../../components/ds/page'
import { EmptyState } from '../../../components/ds/empty-state'
import { Aside, FigureRow, HeadActions, Panel, Workspace } from '../../../components/studio/workspace'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { pageTitle } from '../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Suport')
}


async function Content() {
  await connection() // cases and counts change at runtime
  const store = await readStore()
  const now = new Date()
  const open = openCases(store)
  const closedCount = allCases(store).length - open.length
  const notices = sentNotices(store)
  const today = intentCounts(store, new Date(`${now.toISOString().slice(0, 10)}T00:00:00.000Z`))
  const { lang, t } = await getT()
  const topic = (intent: string): string => t(`sup.topic.${intent}` as Key)
  const day = (value: string): string => (lang === 'en' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? formatDate('en', `${value}T12:00:00Z`) : showDate(value))
  const quiet = open.length === 0 && notices.length === 0 && today.length === 0

  const asked = today.reduce((n, row) => n + row.count, 0)
  // the four counts are real whether or not anything waits; on a quiet day they are links to nothing, so they are plain tiles
  const figures = (
    <FigureRow
      figures={[
        { art: 'chat', label: t('sup.open'), value: open.length, href: quiet ? undefined : '#cazuri' },
        { art: 'check', label: t('tc.sup.closed'), value: closedCount },
        { art: 'report', label: t('sup.notices'), value: notices.length, href: quiet ? undefined : '#anunturi' },
        { art: 'refund', label: t('sup.today'), value: asked, href: quiet ? undefined : '#azi' },
      ]}
    />
  )
  if (quiet) {
    return (
      <div className="grid gap-3">
        {figures}
        <div className="ds-card"><EmptyState title={t('sup.quiet')} subtitle={closedCount > 0 ? t('sup.closed', { n: closedCount }) : t('sup.quiet.sub')} /></div>
      </div>
    )
  }

  return (
    <div className="grid gap-3">
      {figures}
      <Workspace
        aside={
          <Aside title={t('tc.aside.title')}>
            <section aria-labelledby="anunturi" className="grid gap-2">
              <h3 id="anunturi" className="scroll-mt-4 text-footnote font-semibold text-ink">{t('sup.notices')}</h3>
              {notices.length === 0 ? (
                <p className="text-caption text-ink-3">{t('sup.notices.none')}</p>
              ) : (
                <ul className="grid gap-2">
                  {notices.map((n, i) => (
                    <li key={`${n.slot_id}-${n.at}-${i}`} className="grid gap-1 rounded-ctl border border-edge bg-sunken/40 px-3 py-2 text-footnote">
                      <span>{t('sup.moved', { act: n.act, from: showSlotTime(n.from), to: showSlotTime(n.to) })}</span>
                      <span><Badge tone="success">{n.fans === 1 ? t('sup.fan.one') : t('sup.fan.many', { n: n.fans })}</Badge></span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section aria-labelledby="azi" className="grid gap-2 border-t border-line pt-3">
              <h3 id="azi" className="scroll-mt-4 text-footnote font-semibold text-ink">{t('sup.today')}</h3>
              {today.length === 0 ? (
                <p className="text-caption text-ink-3">{t('sup.today.none')}</p>
              ) : (
                <Table bare>
                  <thead>
                    <tr>
                      <Th>{t('sup.col.topic')}</Th>
                      <Th num>{t('sup.col.count')}</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {today.map((row) => (
                      <tr key={row.intent}>
                        <Td role="primary">{topic(row.intent)}</Td>
                        <Td num role="value" className="font-semibold">{row.count}</Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </section>
          </Aside>
        }
      >
        <Panel titleId="cazuri" title={<>{t('sup.open')} {open.length > 0 && <Badge tone="warn">{open.length}</Badge>}</>}>
          {open.length === 0 ? (
            <p className="text-sm text-ink-3">{t('sup.open.none')} {closedCount > 0 ? t('sup.closed', { n: closedCount }) : ''}</p>
          ) : (
            <div className="grid gap-3">
              {open.map((c) => (
                <article key={c.id} className={`grid gap-3 rounded-ctl border bg-sunken/40 p-4 ${c.reason === 'conflict' ? 'border-warn/60' : 'border-edge'}`} data-testid="support-case">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="accent">{topic(c.intent)}</Badge>
                    <Badge tone={c.reason === 'conflict' ? 'warn' : 'neutral'}>{t(`sup.reason.${c.reason}` as Key)}</Badge>
                    <span className="text-xs text-ink-3">{day(c.created_at.slice(0, 10))}</span>
                  </div>
                  <div className="grid gap-1">
                    <p className="text-headline font-semibold text-ink">„{c.question}”</p>
                    <p className="text-sm">
                      <Link className="ds-link" href={`/bilet/${c.barcode}`}>{t('sup.ticket', { code: c.barcode })}</Link>
                    </p>
                  </div>
                  <div className="grid gap-2 rounded-ctl border border-line bg-surface p-3">
                    <p className="ds-eyebrow">{t('sup.prepared')}</p>
                    {c.facts.length === 0 ? (
                      <p className="text-sm">{t('sup.noFacts')}</p>
                    ) : (
                      <ul className="grid gap-2">
                        {c.facts.map((f, i) => (
                          <li key={i} className="text-sm">
                            {tr(lang, f.label)}: <Badge tone="accent">{day(f.value)}</Badge>{' '}
                            <span className="text-ink-3">
                              {'ticket_field' in f.source ? t('sup.fromTicket') : t('sup.fromDoc', { doc: f.source.document, sentence: f.source.sentence })}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <form action={closeCaseAction}>
                    <input type="hidden" name="id" value={c.id} />
                    <Button type="submit" variant="ghost">{t('sup.close')}</Button>
                  </form>
                </article>
              ))}
            </div>
          )}
        </Panel>
      </Workspace>
    </div>
  )
}

export default async function Suport() {
  const { t } = await getT()
  return (
    <div>
      <PageHeader section title={t('sup.title')} subtitle={<Intro text={t('sup.subtitle')} more={t('calm.about')} />} action={<HeadActions />} />
      <Suspense fallback={<PageSkeleton />}>
        <Content />
      </Suspense>
    </div>
  )
}
