import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense, type ReactNode } from 'react'
import { Badge, type BadgeTone } from '../../../components/ds/badge'
import { Intro, PageHeader, StatRow } from '../../../components/ds/page'
import { AsideLink, Panel } from '../../../components/ds/panel'
import { Fold } from '../../../components/ds/calm'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { Table, Td, Th } from '../../../components/ds/table'
import { TICKETING_KINDS } from '../../../domain/ingest/events'
import { isStandIn } from '../../../domain/platform/mirror'
import { OUTBOX_TYPES } from '../../../domain/platform/outbox'
import { integrationOverview } from '../../../domain/platform/overview'
import type { Key } from '../../../lib/i18n'
import { formatDate, formatNumber, formatTime } from '../../../lib/i18n/lang'
import { getT } from '../../../lib/i18n/server'
import { pageTitle } from '../../../lib/i18n/titles'
import { requireView } from '../../../lib/session'
import { readStore } from '../../../twin/request'

export async function generateMetadata() {
  return pageTitle('Integrare')
}

type Status = 'standin' | 'notconnected' | 'receiving'
const STATUS_TONE: Record<Status, BadgeTone> = { standin: 'warn', notconnected: 'neutral', receiving: 'ok' }

/** One honest sentence per place the page says "nothing real here": the keys of what is not connected. */
const NOT_CONNECTED: readonly Key[] = ['integ.not.platform', 'integ.not.login', 'integ.not.mirror', 'integ.not.delivery', 'integ.not.aliases']

function Arrow() {
  return (
    <span aria-hidden="true" className="flex items-center justify-center text-xl text-ink-3 max-md:rotate-90">
      →
    </span>
  )
}

async function Content() {
  await connection() // the counts are of this moment
  const store = await readStore()
  await requireView(store, { page: 'harta' }) // the organiser and the owner, like the data sources page
  const { t, lang } = await getT()
  const o = integrationOverview(store)
  const n = (v: number): string => formatNumber(lang, v)
  const at = (iso: string): string => `${formatDate(lang, iso)}, ${formatTime(lang, iso)}`
  const status = (s: Status) => <Badge tone={STATUS_TONE[s]} className="whitespace-nowrap" data-testid={`integ-status-${s}`}>{t(`integ.st.${s}` as Key)}</Badge>
  const mirrorLine = (s: { total: number; standIn: number; platform: number }) => t('integ.num.mirror', { n: n(s.total), standIn: n(s.standIn), platform: n(s.platform) })
  const refunds: Status = o.mirror.byKind.order_refunded > 0 ? 'receiving' : 'notconnected'

  const flows: { id: string; title: Key; body: Key }[] = [
    { id: 'platform', title: 'integ.flow.platform.title', body: 'integ.flow.platform.body' },
    { id: 'door', title: 'integ.flow.door.title', body: 'integ.flow.door.body' },
    { id: 'scena', title: 'integ.flow.scena.title', body: 'integ.flow.scena.body' },
  ]

  const adds: { id: string; href: string; title: Key; body: Key; stats: { label: Key; value: number }[] }[] = [
    { id: 'control', href: '/control', title: 'integ.adds.control', body: 'integ.adds.control.body', stats: [{ label: 'integ.adds.control.qm', value: o.scena.qmQuestions }] },
    { id: 'people', href: '/consola/oameni', title: 'integ.adds.people', body: 'integ.adds.people.body', stats: [{ label: 'integ.adds.people.posts', value: o.scena.posts }, { label: 'integ.adds.people.accreditations', value: o.scena.accreditations }] },
    { id: 'decisions', href: '/consola/decizii', title: 'integ.adds.decisions', body: 'integ.adds.decisions.body', stats: [{ label: 'integ.adds.decisions.decisions', value: o.scena.decisions }, { label: 'integ.adds.decisions.events', value: o.scena.journalEvents }] },
    { id: 'bucla', href: '/consola/bucla', title: 'integ.adds.bucla', body: 'integ.adds.bucla.body', stats: [{ label: 'integ.adds.bucla.links', value: o.scena.trackedLinks }] },
    { id: 'frontrow', href: '/consola/frontrow', title: 'integ.adds.frontrow', body: 'integ.adds.frontrow.body', stats: [{ label: 'integ.adds.frontrow.requests', value: o.scena.frontrowRequests }] },
  ]

  const standIn: { id: string; title: Key; body: Key; open?: { href: string; label: Key } }[] = [
    { id: 'shop', title: 'integ.standin.shop', body: 'integ.standin.shop.body', open: { href: '/magazin', label: 'integ.standin.shop.open' } },
    { id: 'emitter', title: 'integ.standin.emitter', body: 'integ.standin.emitter.body', open: { href: '/regie#date', label: 'integ.standin.emitter.open' } },
    { id: 'buyers', title: 'integ.standin.buyers', body: 'integ.standin.buyers.body' },
  ]

  const section = (id: string, title: Key, sub: Key | null, children: ReactNode) => (
    <Panel titleId={`integ-${id}`} title={t(title)} subtitle={sub ? t(sub) : undefined} data-testid={`integ-section-${id}`}>
      {children}
    </Panel>
  )
  // a secondary part of the page: one closed row with its name and its count; the words under the name open with it
  const folded = (id: string, title: Key, sub: Key | null, meta: ReactNode, children: ReactNode) => (
    <Fold titleId={`integ-${id}`} title={t(title)} meta={meta} data-testid={`integ-section-${id}`}>
      {sub && <p className="ds-panel-sub mb-3">{t(sub)}</p>}
      {children}
    </Fold>
  )

  return (
    <div className="ds-tpage" data-tour="integrare" data-testid="integrare">
      <PageHeader
        title={t('integ.title')}
        subtitle={<Intro text={t('integ.sub')} more={t('calm.about')} />}
        action={
          <span className="flex flex-wrap items-center gap-2">
            <Badge tone={o.mirror.heardFromPlatform ? 'ok' : 'neutral'} data-testid="integ-platform">{o.mirror.heardFromPlatform ? t('integ.top.on') : t('integ.top.off')}</Badge>
            <Badge tone="warn" data-testid="integ-standin-on">{t('integ.top.standin')}</Badge>
          </span>
        }
      />

      <StatRow
        kpi
        stats={[
          { art: 'box', label: t('td.integ.k.products'), value: n(o.port.products), hint: t('td.integ.k.port') },
          { art: 'payment', label: t('integ.row.orders'), value: n(o.port.orders), hint: t('td.integ.k.port') },
          { art: 'ticket', label: t('integ.row.tickets'), value: n(o.port.tickets), hint: t('td.integ.k.port') },
          { art: 'report', label: t('td.integ.k.received'), value: n(o.mirror.journal), hint: t('td.integ.k.mirror') },
        ]}
      />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      {section(
        'flow',
        'integ.flow.title',
        null,
        <div className="grid gap-2 md:grid-cols-[1fr_auto_1fr_auto_1fr]" data-testid="integ-flow">
          {flows.flatMap((f, i) => [
            i > 0 ? <Arrow key={`a${i}`} /> : null,
            <div key={f.id} className="ds-tile" data-testid={`integ-flow-${f.id}`}>
              <p className="ds-title">{t(f.title)}</p>
              <p className="ds-subtitle">{t(f.body)}</p>
            </div>,
          ])}
        </div>,
      )}

      {section(
        'from',
        'integ.from.title',
        'integ.from.sub',
        <div className="grid gap-3">
        <Table bare data-testid="integ-from">
          <thead>
            <tr>
              <Th>{t('integ.col.what')}</Th>
              <Th>{t('integ.col.how')}</Th>
              <Th>{t('integ.col.now')}</Th>
              <Th>{t('integ.col.numbers')}</Th>
            </tr>
          </thead>
          <tbody>
            <tr data-testid="integ-row-catalog">
              <Td role="primary"><strong>{t('integ.row.catalog')}</strong></Td>
              <Td role="meta">{t('integ.row.catalog.how')}</Td>
              <Td role="value">{status('standin')}</Td>
              <Td role="meta">{t('integ.num.products', { n: n(o.port.products) })}</Td>
            </tr>
            <tr data-testid="integ-row-orders">
              <Td role="primary"><strong>{t('integ.row.orders')}</strong></Td>
              <Td role="meta">{t('integ.row.orders.how')}</Td>
              <Td role="value">{status('standin')}</Td>
              <Td role="meta">
                <span className="grid gap-0.5">
                  <span>{t('integ.num.port', { n: n(o.port.orders) })}</span>
                  <span>{mirrorLine(o.mirror.orders)}</span>
                </span>
              </Td>
            </tr>
            <tr data-testid="integ-row-tickets">
              <Td role="primary"><strong>{t('integ.row.tickets')}</strong></Td>
              <Td role="meta">{t('integ.row.tickets.how')}</Td>
              <Td role="value">{status('standin')}</Td>
              <Td role="meta">
                <span className="grid gap-0.5">
                  <span>{t('integ.num.port', { n: n(o.port.tickets) })}</span>
                  <span>{mirrorLine(o.mirror.tickets)}</span>
                  <span>{t('integ.num.checkedIn', { n: n(o.mirror.checkedInTickets) })}</span>
                </span>
              </Td>
            </tr>
            <tr data-testid="integ-row-refunds">
              <Td role="primary"><strong>{t('integ.row.refunds')}</strong></Td>
              <Td role="meta">{t('integ.row.refunds.how')}</Td>
              <Td role="value">{status(refunds)}</Td>
              <Td role="meta">{t('integ.num.refunded', { n: n(o.mirror.refundedOrders) })}</Td>
            </tr>
            <tr data-testid="integ-row-identity">
              <Td role="primary"><strong>{t('integ.row.identity')}</strong></Td>
              <Td role="meta">{t('integ.row.identity.how')}</Td>
              <Td role="value">{status('standin')}</Td>
              <Td role="meta"><span className="text-ink-3">{t('integ.num.na')}</span></Td>
            </tr>
          </tbody>
        </Table>
          <p className="ds-body" data-testid="integ-port">{t('integ.standin.port', { products: n(o.port.products), orders: n(o.port.orders), tickets: n(o.port.tickets) })}</p>
        </div>,
      )}

      {folded(
        'adds',
        'integ.adds.title',
        'integ.adds.sub',
        adds.length,
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="integ-adds">
          {adds.map((a) => (
            <div key={a.id} className="ds-tile" data-testid={`integ-adds-${a.id}`}>
              <Link href={a.href} className="ds-title ds-link">{t(a.title)}</Link>
              <p className="ds-subtitle">{t(a.body)}</p>
              <dl className="mt-1 flex flex-wrap gap-x-5 gap-y-1">
                {a.stats.map((s) => (
                  <div key={s.label}>
                    <dt className="text-xs text-ink-3">{t(s.label)}</dt>
                    <dd className="ds-tile-num">{n(s.value)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>,
      )}

      {folded(
        'standin',
        'integ.standin.title',
        'integ.standin.sub',
        <Badge tone="warn">{t('integ.st.standin')}</Badge>,
        <div className="grid gap-3" data-testid="integ-standin">
          <div className="grid gap-3 md:grid-cols-3">
            {standIn.map((s) => (
              <div key={s.id} className="ds-tile" data-testid={`integ-standin-${s.id}`}>
                <p className="flex flex-wrap items-center gap-2">
                  <span className="ds-title">{t(s.title)}</span>
                  <Badge tone="warn">{t('integ.st.standin')}</Badge>
                </p>
                <p className="ds-subtitle">{t(s.body)}</p>
                {s.open && <Link href={s.open.href} className="ds-link text-sm">{t(s.open.label)}</Link>}
              </div>
            ))}
          </div>
        </div>,
      )}

      {folded(
        'outbox',
        'integ.out.title',
        'integ.out.sub',
        n(o.outbox.recent.length),
        <div className="grid gap-3" data-testid="integ-outbox">
          <div className="grid gap-3 md:grid-cols-3">
            {OUTBOX_TYPES.map((type) => (
              <div key={type} className="ds-tile" data-testid={`integ-outbox-${type}`}>
                <p className="ds-title">{t(`integ.out.type.${type}` as Key)}</p>
                <p className="ds-tile-num" data-testid={`integ-outbox-count-${type}`}>{t('integ.out.count', { n: n(o.outbox.byType[type]) })}</p>
                <p className="ds-body">{type === 'grant_ticket' ? t('integ.out.producer.grant_ticket') : t('integ.out.producer.none')}</p>
              </div>
            ))}
          </div>
          {o.outbox.recent.length === 0 ? (
            <p className="ds-body" data-testid="integ-outbox-empty">{t('integ.out.empty')}</p>
          ) : (
            <Table bare data-testid="integ-outbox-list">
              <thead>
                <tr>
                  <Th>{t('integ.out.col.type')}</Th>
                  <Th>{t('integ.out.col.decision')}</Th>
                  <Th>{t('integ.out.col.when')}</Th>
                  <Th>{t('integ.out.col.state')}</Th>
                </tr>
              </thead>
              <tbody>
                {o.outbox.recent.map((i) => (
                  <tr key={i.id}>
                    <Td role="primary">{t(`integ.out.type.${i.type}` as Key)}</Td>
                    <Td role="meta"><code className="text-xs">{i.ref}</code></Td>
                    <Td role="meta">{at(i.created_at)}</Td>
                    <Td role="value"><Badge tone="neutral">{t('integ.out.notsent')}</Badge></Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </div>,
      )}

      {section(
        'recent',
        'integ.recent.title',
        'integ.recent.sub',
        <div className="grid gap-3" data-testid="integ-recent">
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm" data-testid="integ-recent-total">
            <span className="font-semibold">{t('integ.recent.total', { n: n(o.mirror.journal) })}</span>
            {o.mirror.lastAt && <span className="text-ink-3">{t('integ.recent.last', { at: at(o.mirror.lastAt) })}</span>}
          </p>
          <ul className="flex flex-wrap gap-2" aria-label={t('integ.recent.title')}>
            {TICKETING_KINDS.map((k) => (
              <li key={k}>
                <Badge tone="neutral" data-testid={`integ-kind-${k}`}>{t(`integ.recent.kind.${k}` as Key)}: {n(o.mirror.byKind[k])}</Badge>
              </li>
            ))}
          </ul>
          {o.mirror.recent.length === 0 ? (
            <p className="ds-body" data-testid="integ-recent-empty">{t('integ.recent.empty')}</p>
          ) : (
            <Table bare data-testid="integ-recent-list">
              <thead>
                <tr>
                  <Th>{t('integ.recent.col.event')}</Th>
                  <Th>{t('integ.recent.col.ref')}</Th>
                  <Th>{t('integ.recent.col.from')}</Th>
                  <Th>{t('integ.recent.col.when')}</Th>
                </tr>
              </thead>
              <tbody>
                {o.mirror.recent.map((e) => (
                  <tr key={e.id}>
                    <Td role="primary">{t(`integ.recent.kind.${e.kind}` as Key)}</Td>
                    <Td role="meta"><code className="text-xs">{e.ref}</code></Td>
                    <Td role="meta">{isStandIn(e) ? t('integ.recent.from.standin') : t('integ.recent.from.platform', { source: e.source })}</Td>
                    <Td role="meta">{at(e.received_at)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </div>,
      )}

      {folded(
        'not',
        'integ.not.title',
        null,
        NOT_CONNECTED.length,
        <ul className="grid gap-3 text-sm" data-testid="integ-not">
          {NOT_CONNECTED.map((k) => (
            <li key={k} className="grid justify-items-start gap-1">
              <Badge tone="neutral">{t('integ.st.notconnected')}</Badge>
              <span className="ds-subtitle">{t(k)}</span>
            </li>
          ))}
        </ul>,
      )}
      <AsideLink href="/consola/surse" title={t('integ.link.surse')} data-testid="integ-surse-link" />
      </div>
    </div>
  )
}

export default function Integrare() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content />
    </Suspense>
  )
}
