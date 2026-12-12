import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Intro, Notice, PageHeader } from '../../components/ds/page'
import { ActionRow, ActionRows, Fold } from '../../components/ds/calm'
import { SectionTabs } from '../../components/ds/section-tabs'
import { ShowAll } from '../../components/ds/show-all'
import { ConsoleShell } from '../../components/shell/console-shell'
import { Badge } from '../../components/ui/badge'
import { Panel } from '../../components/ds/panel'
import { SCENARIOS } from '../../domain/scenarii/catalog'
import { currentRun, getScenario, waitingReason } from '../../domain/scenarii/engine'
import { wallHref } from '../../domain/scenarii/wall-types'
import { ButtonLink } from '../../components/ds/button'
import { TourStartButton } from '../../components/tour/tour'
import { pageTitle } from '../../lib/i18n/titles'
import { trScenario } from '../../lib/i18n/glossary-scenarios'
import { getT } from '../../lib/i18n/server'
import { switchRecord, isOn } from '../../domain/ops/switches'
import { SWITCH_IDS } from '../../domain/ops/types'
import { currentAccess, mayView, requireView } from '../../lib/session'
import { Switches } from './switches'
import { readStore } from '../../twin/request'
import { ResetPanel } from '../reset-panel'
import { RunControls, StartButtons } from './forms'
import { EmitterPanel } from './emitter-panel'
import { ingestConfig } from '../../domain/ingest/config'
import { PageSkeleton } from '../../components/ds/skeleton'

/** How many scenarios a phone shows before „Arată toate”: about two screens of them. */
const FIRST_SCENARIOS = 6

export async function generateMetadata() {
  return pageTitle('Regie')
}

async function Content() {
  await connection() // the run moves with the clock
  const store = await readStore()
  await requireView(store, { page: 'regie' })
  // the wall frames the pages of every role: only the password session opens it
  const wall = await mayView(store, { page: 'wall' })
  const run = currentRun(store)
  const going = run?.status === 'in_curs' ? run : null
  const scenario = run ? getScenario(run.scenario_id) : null
  const { t, lang } = await getT()
  const waiting = going ? waitingReason(store, new Date()) : null
  const owner = (await currentAccess())?.kind === 'owner'
  const switches = SWITCH_IDS.map((id) => {
    const r = switchRecord(store, id)
    return { id, on: r?.on === true, by: r?.by ?? null, at: r?.at ?? null }
  })

  const runPanel = run && scenario && (
    <>
      {waiting && <p className="text-sm text-warn-ink" role="status" data-testid="regie-waiting">{t('regie.waiting')}: {trScenario(lang, waiting)}</p>}
      <ol className="grid gap-1.5 text-sm">
        {scenario.steps.map((s, i) => {
          const done = i < run.done_steps
          return (
            <li key={i} className={`flex gap-2 ${done ? 'text-ink-3' : ''} ${going && i === run.done_steps ? 'font-semibold' : ''}`}>
              <span aria-hidden="true">{done ? '✓' : going && i === run.done_steps ? '→' : '·'}</span>
              <span>{run.mode === 'automat' ? `${s.at_seconds} s · ` : ''}{trScenario(lang, s.label)}</span>
            </li>
          )
        })}
      </ol>
      {going && (
        <div className="mt-1">
          <RunControls manual={run.mode === 'manual'} />
        </div>
      )}
    </>
  )
  const runTitle = run && scenario && (
    <>
      {going ? t('regie.running') : t('regie.last')}: {trScenario(lang, scenario.title)}{' '}
      <Badge tone={going ? 'accent' : run.status === 'terminat' ? 'success' : 'neutral'}>{going ? (run.mode === 'automat' ? t('regie.mode.auto') : t('regie.mode.manual')) : run.status === 'terminat' ? t('regie.status.done') : t('regie.status.stopped')}</Badge>
    </>
  )
  const runProgress = run && scenario && <span data-testid="progres">{t('regie.stepOf', { done: run.done_steps, total: scenario.steps.length })}</span>

  return (
    <div className="ds-tpage">
      <PageHeader
        title={t('regie.title')}
        subtitle={
          <Intro text={t('regie.subtitle')} more={t('calm.about')}>
            <p>{t('regie.scenariosNote')}</p>
            <p>{t('regie.wallNote')} {wall ? '' : t('regie.wallNeedsPassword')}</p>
          </Intro>
        }
      />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      {/* what is running now stands above the tabs, open; a run that has ended is one folded row */}
      {run && scenario && going && (
        <Panel titleId="ruleaza" className="border-brand" title={runTitle} subtitle={runProgress} action={wall ? <Link className="ds-link text-sm" href={wallHref({ scenario: scenario.id })}>{t('regie.openWall')}</Link> : undefined}>
          {runPanel}
        </Panel>
      )}
      {run && scenario && !going && (
        <Fold titleId="ruleaza" title={runTitle} meta={runProgress}>
          {runPanel}
        </Fold>
      )}

      <SectionTabs
        always
        label={t('regie.title')}
        sections={[
          {
            id: 'scenarii',
            label: t('regie.scenarios'),
            short: t('regie.tab.scenarios'),
            className: 'ds-card ds-panel',
            body: (
              <>
                <h2 id="scenarii" className="ds-panel-title">{t('regie.scenarios')}</h2>
                <p className="ds-panel-sub">{t('calm.regie.scenarios.sub')}</p>
                {going && scenario && <Notice tone="brand" role="status" className="mt-3">{t('regie.busy', { title: trScenario(lang, scenario.title) })}</Notice>}
                <div className="mt-3">
                <ShowAll always more={t('regie.scenarios.all', { n: SCENARIOS.length })} less={t('regie.scenarios.fewer')}>
                  <ActionRows>
                    {SCENARIOS.map((s, i) => {
                      const why = s.blocked?.(store) ?? null
                      return (
                        <ActionRow
                          key={s.id}
                          data-extra={i >= FIRST_SCENARIOS ? '' : undefined}
                          tabIndex={i === FIRST_SCENARIOS ? -1 : undefined}
                          title={trScenario(lang, s.title)}
                          sub={
                            <details className="ds-clamp">
                              <summary>{trScenario(lang, s.summary)}</summary>
                            </details>
                          }
                          action={<StartButtons id={s.id} disabled={going !== null || why !== null} wall={wall ? wallHref({ scenario: s.id }) : undefined} />}
                        >
                          {why && <p className="text-sm text-warn-ink">{trScenario(lang, why)}</p>}
                        </ActionRow>
                      )
                    })}
                  </ActionRows>
                </ShowAll>
                </div>
              </>
            ),
          },
          {
            id: 'comutatoare',
            label: t('ops.sw.title'),
            short: t('regie.tab.switches'),
            className: 'ds-card ds-panel',
            testId: 'ops-section',
            body: (
              <>
                <h2 id="comutatoare" className="ds-panel-title">{t('ops.sw.title')}</h2>
                {owner ? (
                  <>
                    <Intro className="mb-3" text={t('ops.sw.note')} more={t('cn.details')} />
                    <Switches initial={switches} />
                    <p className="mt-3 text-sm"><Link className="ds-link" href="/regie/stare" data-testid="ops-status-link">{t('ops.status.title')}</Link></p>
                  </>
                ) : (
                  <p className="ds-panel-sub" data-testid="ops-owner-only">{t('ops.sw.ownerOnly')}</p>
                )}
              </>
            ),
          },
          {
            id: 'date',
            label: t('calm.regie.tab.data'),
            short: t('calm.regie.tab.data.short'),
            className: 'grid gap-3',
            body: (
              <>
                <section className="ds-card ds-panel" aria-labelledby="zero">
                  <h2 id="zero" className="ds-panel-title">{t('regie.reset.title')}</h2>
                  <p className="ds-panel-sub mb-3">{t('regie.reset.note')}</p>
                  <ResetPanel />
                </section>
                <section className="ds-card ds-panel" aria-labelledby="emitator">
                  <h2 id="emitator" className="ds-panel-title">{t('regie.emitter.title')}</h2>
                  <Intro className="mb-3" text={t('regie.emitter.note')} more={t('cn.details')} />
                  {isOn(store, 'emitter_off') && <p className="mb-2 text-sm text-warn-ink" role="status" data-testid="emitter-switched-off">{t('ops.emitter.off')}</p>}
                  <EmitterPanel initial={(({ running, started_at, last_tick_at, sent_total, last_error, cursor_ms }) => ({ running, started_at, last_tick_at, sent_total, last_error, cursor: cursor_ms > 0 ? new Date(cursor_ms).toISOString() : null }))(ingestConfig(store).emitter)} />
                  <p className="mt-3 text-sm"><Link className="ds-link" href="/consola/surse">{t('regie.emitter.sources')}</Link></p>
                </section>
              </>
            ),
          },
          {
            id: 'prezentare',
            label: t('calm.regie.tab.pitch'),
            short: t('calm.regie.tab.pitch'),
            className: 'ds-card ds-panel',
            body: (
              <>
                <h2 id="prezentare" className="ds-panel-title">{t('calm.regie.tab.pitch')}</h2>
                <ActionRows className="mt-2">
                  <ActionRow title={t('calm.start.tour.title')} sub={t('calm.regie.tour.sub')} action={<TourStartButton />} />
                  {owner && <ActionRow title={t('pz.remote.title')} sub={t('pz.entry.text')} action={<ButtonLink href="/telecomanda" prefetch={false} variant="secondary" size="sm" data-testid="regie-remote" aria-label={t('calm.open', { what: t('pz.remote.title') })}>{t('calm.openIt')}</ButtonLink>} />}
                  {owner && <ActionRow title={t('pz.stage.title')} sub={t('calm.regie.stage.sub')} action={<ButtonLink href="/prezentare/ecran" prefetch={false} variant="secondary" size="sm" data-testid="regie-stage" aria-label={t('calm.open', { what: t('pz.stage.title') })}>{t('calm.openIt')}</ButtonLink>} />}
                  <ActionRow
                    title={t('calm.regie.wall')}
                    sub={<>{t('regie.wallNote')} {wall ? <>{t('regie.wallLayout')} {t('regie.wallLayoutLink')}.</> : t('regie.wallNeedsPassword')}</>}
                    action={wall ? <ButtonLink href={wallHref({ layout: 'eveniment' })} variant="secondary" size="sm">{t('regie.openWall')}</ButtonLink> : undefined}
                  />
                  <ActionRow title="Event Control" sub={t('calm.start.control.sub')} action={<ButtonLink href="/control" variant="secondary" size="sm">{t('calm.start.control.open')}</ButtonLink>} />
                  <ActionRow title={t('qr.title')} sub={t('calm.regie.qr.sub')} action={<ButtonLink href="/qr" variant="secondary" size="sm" aria-label={t('calm.open', { what: t('qr.title') })}>{t('calm.openIt')}</ButtonLink>} />
                </ActionRows>
              </>
            ),
          },
        ]}
      />
      </div>
    </div>
  )
}

export default function Regie() {
  return (
    <ConsoleShell zone="regie" padded>
      <Suspense fallback={<PageSkeleton />}>
        <Content />
      </Suspense>
    </ConsoleShell>
  )
}
