import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Intro, PageHeader, StatRow } from '../../../components/ds/page'
import { Panel, PageNote, Split } from '../../../components/ds/panel'
import { Fold } from '../../../components/ds/calm'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { ConsoleShell } from '../../../components/shell/console-shell'
import { Badge } from '../../../components/ds/badge'
import type { Key } from '../../../lib/i18n'
import { localeOf } from '../../../lib/i18n/lang'
import { getT } from '../../../lib/i18n/server'
import { pageTitle } from '../../../lib/i18n/titles'
import { requireView } from '../../../lib/session'
import type { ErrorClass } from '../../../lib/ops-runtime'
import { readStore } from '../../../twin/request'
import { loadStatus } from '../../../twin/status'
import { QmLangSetting } from './qm-lang'

export async function generateMetadata() {
  return pageTitle('Starea scenei')
}

const TONE = { ok: 'ok', amber: 'warn', red: 'scarlet' } as const

function Row({ label, children, testid }: { label: string; children: React.ReactNode; testid?: string }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[16rem_1fr]" data-testid={testid}>
      <dt className="ds-subtitle text-ink-3">{label}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  )
}

async function Content() {
  await connection() // the status is of this moment
  const store = await readStore()
  await requireView(store, { page: 'stare' })
  const { t, lang } = await getT()
  const s = await loadStatus()
  const when = (iso: string | null): string => (iso ? new Date(iso).toLocaleString(localeOf(lang)) : t('ops.status.never'))
  const err = (c: ErrorClass | null): string => (c ? t(`ops.err.${c}` as Key) : t('ops.err.none'))
  const kb = (n: number): string => `${(n / 1024).toLocaleString(localeOf(lang), { maximumFractionDigits: 0 })} KB`
  const on = s.switches.filter((x) => x.on)

  return (
    <div className="ds-tpage" data-testid="stare" data-level={s.level}>
      <PageHeader
        title={t('ops.status.title')}
        subtitle={<Intro text={t('ops.status.subtitle')} more={t('calm.about')} />}
        action={
          <>
            <Badge tone={TONE[s.level]} data-testid="stare-level">{t(`ops.status.level.${s.level}` as Key)}</Badge>
            <Link className="ds-btn" data-variant="secondary" data-size="md" href="/regie#comutatoare">
              {t('ops.status.back')}
            </Link>
          </>
        }
      />
      <StatRow
        kpi
        stats={[
          { label: t('ops.status.size'), value: kb(s.store.size_bytes), hint: t('ops.status.records', { n: s.store.records, journal: s.store.journal }) },
          { label: t('ops.status.health'), value: s.store.health.ok ? t('ops.status.health.ok', { ms: s.store.health.ms }) : t('ops.status.health.bad'), text: true, hint: t(`ops.status.backend.${s.store.backend}` as Key) },
          { label: t('ops.status.model'), value: s.model.calls_last_hour.total, hint: t('ops.status.model.calls', { total: s.model.calls_last_hour.total, failed: s.model.calls_last_hour.failed, fallback: s.model.calls_last_hour.fallback }) },
          { label: t('ops.status.switches'), value: on.length, hint: on.length === 0 ? t('ops.status.switches.none') : on.map((x) => t(`ops.sw.${x.id}.title` as Key)).join(', ') },
        ]}
      />

      <Split
        aside={
          <>
            <Panel title={t('ops.qmlang.title')}>
              <QmLangSetting initial={s.qm_lang.value} />
            </Panel>
            <Panel title={t('ops.status.switches')}>
              <p className="ds-subtitle" data-testid="stare-switches">{on.length === 0 ? t('ops.status.switches.none') : on.map((x) => t(`ops.sw.${x.id}.title` as Key)).join(', ')}</p>
            </Panel>
            <Panel title={t('ops.status.backups')}>
              {s.backups.length === 0 ? (
                <p className="ds-subtitle" data-testid="stare-backups">{t('ops.status.backups.none')}</p>
              ) : (
                <ul className="grid gap-1 text-sm" data-testid="stare-backups">
                  {s.backups.map((b) => (
                    <li key={b.at}>{t('ops.status.backup', { at: when(b.at), records: b.records, journal: b.journal })}</li>
                  ))}
                </ul>
              )}
            </Panel>
          </>
        }
      >
      <Panel title={t('ops.status.store')}>
        <dl className="grid gap-2.5">
          <Row label={t('ops.status.backend')} testid="stare-backend">{t(`ops.status.backend.${s.store.backend}` as Key)}</Row>
          <Row label={t('ops.status.row')} testid="stare-row">
            <code>{s.store.backend === 'supabase' ? s.store.row : t('ops.status.rowNone')}</code>
          </Row>
          <Row label={t('ops.status.size')} testid="stare-size">
            {kb(s.store.size_bytes)}, {t('ops.status.records', { n: s.store.records, journal: s.store.journal })}
          </Row>
          {s.store.backend === 'supabase' && (
            <Row label={t('ops.status.journal')} testid="stare-journal">
              <Badge tone={s.store.journal_archive.state === 'fallback' ? 'warn' : 'ok'} data-testid="stare-journal-state">{t(`ops.status.journal.${s.store.journal_archive.state}` as Key, { n: s.store.journal_archive.archived })}</Badge>
            </Row>
          )}
          <Row label={t('ops.status.version')} testid="stare-version">{s.store.version === null ? t('ops.status.versionNone') : s.store.version}</Row>
          <Row label={t('ops.status.lastWrite')} testid="stare-lastwrite">{when(s.store.last_write_at)}</Row>
          <Row label={t('ops.status.health')} testid="stare-health">
            <Badge tone={s.store.health.ok ? 'ok' : 'scarlet'}>{s.store.health.ok ? t('ops.status.health.ok', { ms: s.store.health.ms }) : t('ops.status.health.bad')}</Badge>
          </Row>
        </dl>
      </Panel>

      <Fold title={t('ops.status.keys')}>
        <dl className="ds-numlist">
          {(['anthropic', 'elevenlabs', 'heygen', 'runpod', 'store'] as const).map((id) => {
            const v = s.services[id]
            return (
              <div key={id} className="ds-tile" data-testid={`stare-svc-${id}`}>
                <dt className="ds-title flex flex-wrap items-center gap-2">
                  {t(`ops.status.svc.${id}` as Key)}{' '}
                  {id !== 'store' && <Badge tone={v.configured ? 'ok' : 'neutral'} data-testid={`stare-key-${id}`}>{v.configured ? t('ops.status.key.set') : t('ops.status.key.unset')}</Badge>}
                </dt>
                <dd className="ds-subtitle text-ink-3">
                  {t('ops.status.lastOk')}: {when(v.last_ok_at)}. {t('ops.status.lastFail')}: {when(v.last_fail_at)}. {t('ops.status.errClass')}: {err(v.error_class)}.
                </dd>
              </div>
            )
          })}
        </dl>
      </Fold>

      <Fold title={t('ops.status.model')}>
        <p className="text-sm" data-testid="stare-model">{t('ops.status.model.calls', { total: s.model.calls_last_hour.total, failed: s.model.calls_last_hour.failed, fallback: s.model.calls_last_hour.fallback })}</p>
      </Fold>

      <Fold title={t('ops.status.emitter')}>
        <p className="text-sm" data-testid="stare-emitter">
          {s.emitter.running ? t('ops.status.emitter.on', { at: when(s.emitter.last_tick_at), n: s.emitter.sent_total }) : t('ops.status.emitter.off')}
          {s.emitter.failing ? ` ${t('ops.status.emitter.failing')}.` : ''}
        </p>
      </Fold>

      <Fold title={t('ops.status.clock')}>
        <p className="text-sm" data-testid="stare-clock" data-mode={s.clock.paused ? 'paused' : s.clock.offset_min !== 0 ? 'moved' : 'utc'}>
          {t(s.clock.paused ? 'ops.status.clock.paused' : s.clock.offset_min !== 0 ? 'ops.status.clock.moved' : 'ops.status.clock.utc', { shown: s.clock.shown, bucharest: s.clock.bucharest, hours: s.clock.behind_min / 60 })}
        </p>
      </Fold>
      </Split>

      <PageNote>{t('ops.status.instance', { at: when(s.instance.started_at) })}</PageNote>
    </div>
  )
}

export default function Stare() {
  return (
    <ConsoleShell zone="regie" padded>
      <Suspense fallback={<PageSkeleton />}>
        <Content />
      </Suspense>
    </ConsoleShell>
  )
}
