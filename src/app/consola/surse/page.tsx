import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Badge } from '../../../components/ds/badge'
import { Panel } from '../../../components/ds/panel'
import { Intro, PageHeader } from '../../../components/ds/page'
import { Fold } from '../../../components/ds/calm'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { Table, Td, Th } from '../../../components/ds/table'
import { ingestConfig, staleAfterSeconds } from '../../../domain/ingest/config'
import { CONTRACT, EXAMPLES, jsonSchemas } from '../../../domain/ingest/docs'
import { EVENT_KINDS, REJECT_REASONS } from '../../../domain/ingest/events'
import { keyTableFromEnv, PRODUCERS } from '../../../domain/ingest/producers'
import { lastMirrorEventAt } from '../../../domain/platform/mirror'
import { requireView } from '../../../lib/session'
import { getEventSink } from '../../../twin/ingest-context'
import { readStore } from '../../../twin/request'
import { CopyButton } from './copy-button'
import { getT } from '../../../lib/i18n/server'
import { formatNumber } from '../../../lib/i18n/lang'
import type { Key, TFn } from '../../../lib/i18n'
import { pageTitle } from '../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Surse de date')
}

const ago = (t: TFn, ms: number | null, now: number): string => {
  if (ms === null) return t('src.never')
  const s = Math.max(0, Math.round((now - ms) / 1000))
  return s < 90 ? t('src.ago.s', { n: s }) : t('src.ago.min', { n: Math.round(s / 60) })
}
/** A sentence with its code in backticks, drawn with the code as code. */
const rich = (text: string) => text.split('`').map((part, i) => (i % 2 === 1 ? <code key={i}>{part}</code> : part))

const curl = (producer: string, kind: keyof typeof EXAMPLES): string =>
  `curl -X POST "$SCENA_URL/api/ingest/events" \\\n  -H "Authorization: Bearer <CHEIA_PRODUCĂTORULUI>" \\\n  -H "X-Scena-Producer: ${producer}" \\\n  -H "Content-Type: application/json" \\\n  -d '${JSON.stringify({ events: [{ ...EXAMPLES[kind], source: producer }] })}'`

async function Content() {
  await connection() // the counters follow the clock
  const store = await readStore()
  await requireView(store, { page: 'harta' })
  const sink = getEventSink()
  const now = new Date().getTime()
  const [stats, rejects, health] = await Promise.all([
    sink.producerStats(PRODUCERS.map((p) => p.id), now).catch(() => null),
    sink.rejects(now - 60 * 60_000).catch(() => []),
    sink.health(),
  ])
  const keys = keyTableFromEnv(process.env)
  const schemas = jsonSchemas()
  const cfg = ingestConfig(store)
  const emitter = cfg.emitter
  const { lang, t } = await getT()
  const kind = (k: string): string => t(`src.kind.${k}` as Key)
  // the events of the ticketing contract go to the mirror, not to the field-event store the counters read: for a producer that sends them the last event is the later of the two
  const lastEventOf = (source: string, fromStats: number | null): number | null => {
    const mirror = lastMirrorEventAt(store, source)
    return mirror === null ? fromStats : fromStats === null ? mirror : Math.max(fromStats, mirror)
  }

  return (
    <>
      {/* the table of producers is wide: this page keeps one column, the state first */}
      <Panel art="chart" titleId="stare" title={t('src.state')}>
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <Badge tone={cfg.source === 'live' ? 'ok' : 'neutral'}>{t('src.source', { value: cfg.source === 'live' ? t('src.source.live') : t('src.source.sim') })}</Badge>
          <Badge tone={!health.reachable ? 'scarlet' : sink.kind === 'supabase' ? 'ok' : 'warn'}>{t('src.sink', { value: sink.kind === 'supabase' ? 'Supabase' : t('src.sink.memory') })}{health.reachable ? '' : t('src.sink.down')}</Badge>
          <Badge tone={emitter.running ? 'ok' : 'neutral'}>{t('src.emitter', { value: emitter.running ? t('src.on') : t('src.off') })}</Badge>
        </p>
        <p className="ds-subtitle">{t('src.stale', { after: Math.round(staleAfterSeconds() / 60) >= 1 ? `${Math.round(staleAfterSeconds() / 60)} min` : `${staleAfterSeconds()} s` })} {t('src.where.a')} <Link className="ds-link" href="/regie#date">{t('src.where.regie')}</Link>. {t('src.where.b')} <Link className="ds-link" href="/consola/integrare">{t('src.where.integrare')}</Link>{t('src.where.c')}</p>
      </Panel>
      <Panel titleId="producatori" title={t('src.producers')} subtitle={t('src.rows.note')}>
        <Table bare>
          <thead>
            <tr>
              <Th>{t('src.col.producer')}</Th>
              <Th>{t('src.col.sends')}</Th>
              <Th>{t('src.col.key')}</Th>
              <Th>{t('src.col.last')}</Th>
              <Th num>{t('src.col.rows')}</Th>
              <Th num>{t('src.col.rejected')}</Th>
              <Th>{t('src.col.reasons')}</Th>
            </tr>
          </thead>
          <tbody>
            {PRODUCERS.map((p) => {
              const st = stats?.find((s) => s.source === p.id)
              const mine = rejects.filter((r) => r.source === p.id).sort((a, b) => b.count - a.count)
              const total = mine.reduce((n, r) => n + r.count, 0)
              return (
                <tr key={p.id} data-testid={`producer-${p.id}`}>
                  <Td role="primary"><strong>{t(`src.prod.${p.id}` as Key)}</strong><span className="ds-wide"><br /><code className="text-xs text-ink-3">{p.id}</code></span></Td>
                  <Td role="detail">{p.kinds.map(kind).join(', ')}</Td>
                  <Td role="value">{keys.kind === 'keys' && keys.hashes.has(p.id) ? <Badge tone="ok">{t('src.key.set')}</Badge> : <Badge tone="warn">{t('src.key.missing')}</Badge>}</Td>
                  <Td role="meta" labelled>{stats ? ago(t, lastEventOf(p.id, st?.last_received_at ?? null), now) : t('src.unreadable')}</Td>
                  <Td num role="detail">{st ? formatNumber(lang, st.rows_last_5min / 5, { maximumFractionDigits: 1 }) : '-'}</Td>
                  <Td num role="meta" labelled>{formatNumber(lang, total)}</Td>
                  <Td role="detail">{mine.length === 0 ? null : mine.slice(0, 3).map((r) => `${r.reason} (${r.count})`).join(', ')}</Td>
                </tr>
              )
            })}
          </tbody>
        </Table>
      </Panel>

      <Fold titleId="contract" title={t('src.how')}>
        <div className="grid gap-3">
        <div className="ds-tile gap-2 text-sm">
          <p>{rich(t('src.how.1', { batch: CONTRACT.maxBatch, kb: CONTRACT.maxBodyKb, version: CONTRACT.version }))}</p>
          <p>{rich(t('src.how.2'))}</p>
          <p>{rich(t('src.how.3'))}</p>
          <p>{rich(t('src.how.4'))}</p>
          <p>{rich(t('src.how.5'))}</p>
          <p>{rich(t('src.how.6'))}</p>
        </div>
        <div className="ds-tile gap-2">
          <p className="flex flex-wrap items-center justify-between gap-2"><span className="ds-title">{t('src.curl')}</span><CopyButton text={curl('porti', 'gate_scan')} /></p>
          <pre className="overflow-x-auto rounded-ctl bg-sunken p-3 text-xs" data-testid="curl-example">{curl('porti', 'gate_scan')}</pre>
        </div>
        <details>
          <summary className="ds-title flex min-h-11 cursor-pointer items-center">{t('src.rejects')}</summary>
          <ul className="ds-body grid gap-1">{Object.entries(REJECT_REASONS).map(([k, v]) => <li key={k}><code>{k}</code>: {lang === 'en' ? t(`src.rej.${k}` as Key) : v}</li>)}</ul>
        </details>
        </div>
      </Fold>

      <Fold titleId="scheme" title={t('src.schemas')} meta={EVENT_KINDS.length}>
        <div className="grid gap-2">
        {EVENT_KINDS.map((k) => (
          <div key={k} className="ds-tile">
            <p className="ds-title">{kind(k)} <code className="text-xs text-ink-3">{k}</code></p>
            <details>
              <summary className="flex min-h-11 cursor-pointer items-center text-sm">{t('src.example')}</summary>
              <pre className="mt-2 overflow-x-auto rounded-ctl bg-sunken p-3 text-xs">{JSON.stringify(EXAMPLES[k], null, 2)}</pre>
              <pre className="mt-2 overflow-x-auto rounded-ctl bg-sunken p-3 text-xs" data-testid={`schema-${k}`}>{JSON.stringify(schemas[k], null, 2)}</pre>
            </details>
          </div>
        ))}
        </div>
      </Fold>
    </>
  )
}

export default async function Surse() {
  const { t } = await getT()
  return (
    <div className="ds-tpage">
      <PageHeader title={t('src.title')} subtitle={<Intro text={t('src.subtitle')} more={t('calm.about')} />} />
      <Suspense fallback={<PageSkeleton />}>
        <Content />
      </Suspense>
    </div>
  )
}
