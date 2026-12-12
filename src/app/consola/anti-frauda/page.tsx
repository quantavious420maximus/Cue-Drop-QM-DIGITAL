import { connection } from 'next/server'
import { Suspense } from 'react'
import { Badge } from '../../../components/ui/badge'
import { Button, ButtonLink } from '../../../components/ui/button'
import { Table, Td, Th } from '../../../components/ui/table'
import { getLaunch } from '../../../domain/antifrauda/launch'
import { accountNetworks } from '../../../domain/antifrauda/networks'
import { getRiskRules, getThresholds, ruleSentence } from '../../../domain/antifrauda/rules'
import { launchStats, stoppedAttempts } from '../../../domain/antifrauda/stats'
import { readStore } from '../../../twin/request'
import { admitNowAction, clearRiskAction, stopLaunchAction } from './actions'
import { LaunchForm, RuleForm, SimulateForm, ThresholdsForm } from './forms'
import { How, PageHeader, StatRow } from '../../../components/ds/page'
import { Panel, Split } from '../../../components/ds/panel'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { getT } from '../../../lib/i18n/server'
import { pageTitle } from '../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Anti-fraudă')
}

async function Clear({ fanId }: { fanId: string }) {
  const { t } = await getT()
  return (
    <form action={clearRiskAction.bind(null, fanId)}>
      <Button type="submit" variant="ghost">{t('af.unblock')}</Button>
    </form>
  )
}

async function Content() {
  await connection() // the launch moves at runtime
  const store = await readStore()
  const { t } = await getT()
  const launch = getLaunch(store)
  const since = launch.started_at ? new Date(launch.started_at) : new Date(0)
  const stats = launchStats(store, since)
  const stopped = stoppedAttempts(store, since)
  const networks = accountNetworks(store)
  const simulated = stopped.some((s) => s.simulated)
  const quiet = stopped.length === 0 || networks.length === 0
  const stoppedTotal = stats.by_decision.verificare + stats.by_decision.coada_lenta

  return (
    <>
      <StatRow
        kpi
        stats={[
          { art: 'refund', label: t('af.k.queue'), value: stats.in_queue },
          { art: 'people', label: t('af.k.admitted'), value: stats.admitted },
          { art: 'ticket', label: t('af.k.sold'), value: stats.sold_tickets },
          { art: 'shield', label: t('af.k.stopped'), value: stoppedTotal, hint: t('af.decisions', { pass: stats.by_decision.trece, check: stats.by_decision.verificare, slow: stats.by_decision.coada_lenta }) },
        ]}
      />
      <p className="ds-pagenote">{t('af.live.note')}{simulated && ` ${t('af.live.sim', { label: t('af.simLabel') })}`}</p>

      <Split
        asideFirst
        aside={
          <Panel titleId="lansare" title={<>{t('af.launch')} <Badge tone={launch.active ? 'success' : 'neutral'}>{launch.active ? t('af.on') : t('af.off')}</Badge></>} subtitle={t('af.tick')}>
            <LaunchForm active={launch.active} rate={launch.admit_per_tick} />
            {launch.active && (
              <div className="ds-asideblock">
                <p className="ds-asideblock-title">{t('td.aside.quick')}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <form action={admitNowAction}><Button type="submit" variant="ghost">{t('af.admit')}</Button></form>
                  <form action={stopLaunchAction}><Button type="submit" variant="danger">{t('af.stop')}</Button></form>
                </div>
              </div>
            )}
          </Panel>
        }
      >
      {/* a list with nothing in it is not drawn (its count is in the tiles above): one line says so for both */}
      {quiet && <p className="ds-card ds-panel ds-subtitle" data-testid="af-quiet">{stopped.length === 0 && t('af.stopped.none')} {networks.length === 0 && t('af.networks.none')}</p>}

      {(stopped.length > 0 || stats.stopped.length > 0) && (
      <Panel titleId="oprite" title={<>{t('af.stopped')} <Badge tone={stopped.length > 0 ? 'warn' : 'success'}>{stopped.length}</Badge></>} subtitle={t('af.stopped.note')}>
        {stopped.length > 0 && (
          <Table bare>
            <thead>
              <tr><Th>{t('af.th.buyer')}</Th><Th>{t('af.th.score')}</Th><Th>{t('af.th.decision')}</Th><Th>{t('af.th.reasons')}</Th><Th>{t('af.th.state')}</Th><Th>{t('af.th.action')}</Th></tr>
            </thead>
            <tbody>
              {stopped.map((s) => (
                <tr key={s.cart_id}>
                  <Td role="primary">{s.buyer} {s.simulated && <Badge tone="warn">{t('af.simLabel')}</Badge>}</Td>
                  <Td role="value" className="font-semibold">{s.score}</Td>
                  <Td role="meta"><Badge tone={s.decision === 'verificare' ? 'warn' : 'neutral'}>{t(`af.decision.${s.decision}` as const)}</Badge></Td>
                  <Td role="meta">
                    <ul className="grid gap-1">
                      {s.reasons.map((r) => (
                        <li key={r.rule}><span className="font-semibold">{r.label}</span> {t('af.points', { n: r.points })} <span className="text-ink-3">{r.text}</span></li>
                      ))}
                    </ul>
                  </Td>
                  <Td role="meta">{s.status}</Td>
                  <Td role="action">{s.fan_id && s.status !== 'Un om a deblocat contul' ? <Clear fanId={s.fan_id} /> : null}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        {stats.stopped.length > 0 && (
          <details className="ds-tile">
            <summary className="ds-title">{t('af.byRule')}</summary>
            <div className="mt-2">
              <Table bare>
                <thead><tr><Th>{t('af.th.rule')}</Th><Th num>{t('af.th.count')}</Th></tr></thead>
                <tbody>
                  {stats.stopped.map((r) => (
                    <tr key={r.rule}><Td role="primary">{r.label}</Td><Td num role="value" className="font-semibold">{r.count}</Td></tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </details>
        )}
      </Panel>
      )}

      {networks.length > 0 && (
      <Panel titleId="retele" title={<>{t('af.networks')} <Badge tone="warn">{networks.length}</Badge></>} subtitle={t('af.networks.note')}>
        <div className="ds-numlist">
          {networks.map((n) => (
            <div key={n.id} className="ds-tile">
              <p className="ds-title">{n.explanation}</p>
              <p className="ds-subtitle">
                {t('af.links')}: {n.links.map((l) => `${t(l.type === 'device' ? 'af.link.device' : l.type === 'card' ? 'af.link.card' : 'af.link.email')} ${l.value_hint}`).join(', ')}
              </p>
              <ul className="mt-1 flex flex-wrap gap-2">
                {n.members.map((m) => (
                  <li key={m.label + ('fan_id' in m ? m.fan_id : m.email)} className="flex items-center gap-2 rounded-ctl border border-line px-2 py-1 text-sm">
                    <span>{m.label}</span>
                    {'fan_id' in m && <Clear fanId={m.fan_id} />}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Panel>
      )}

      <section aria-labelledby="reguli">
        <details className="ds-card ds-panel">
          <summary id="reguli">{t('af.rules')}</summary>
          <div className="ds-panel-body">
            <p className="ds-panel-sub">{t('af.rules.note')}</p>
            <div className="grid gap-2">
              {getRiskRules(store).map((r) => <RuleForm key={r.id} rule={r} sentence={ruleSentence(r)} />)}
            </div>
            <div className="ds-tile"><ThresholdsForm thresholds={getThresholds(store)} /></div>
          </div>
        </details>
      </section>

      <section aria-labelledby="simulare">
        <details className="ds-card ds-panel">
          <summary id="simulare">{t('af.simulate')}</summary>
          <div className="ds-panel-body">
            <p className="ds-panel-sub">{t('af.simulate.note', { label: t('af.simLabel') })}</p>
            <SimulateForm active={launch.active} />
          </div>
        </details>
      </section>
      </Split>
    </>
  )
}

async function Header() {
  const { t } = await getT()
  return (
    <PageHeader section
      title={t('nav.anti-frauda')}
      action={<ButtonLink href="/lansare" variant="ghost">{t('af.room')}</ButtonLink>}
      subtitle={
        <>
          {t('af.sub')}
          <How label={t('calm.about')} className="mt-1"><p>{t('af.detail')}</p></How>
        </>
      }
    />
  )
}

export default function AntiFrauda() {
  return (
    <div className="ds-tpage">
      <Suspense fallback={null}>
        <Header />
      </Suspense>
      <Suspense fallback={<PageSkeleton />}>
        <Content />
      </Suspense>
    </div>
  )
}
