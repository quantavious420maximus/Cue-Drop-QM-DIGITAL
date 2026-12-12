import Link from 'next/link'
import type { Key } from '../../../lib/i18n'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Badge } from '../../../components/ui/badge'
import { Button, ButtonLink } from '../../../components/ui/button'
import { Table, Td, Th } from '../../../components/ui/table'
import { getDraft, listDrafts } from '../../../domain/lansare/prepare'
import { launchReadiness } from '../../../domain/lansare/readiness'
import { formatRonIn, showDateIn } from '../../../domain/suport/templates'
import { readStore } from '../../../twin/request'
import { confirmRuleAction, publishAction, rejectRuleAction } from './actions'
import { LaunchForm } from './forms'
import { Intro, PageHeader, StatRow } from '../../../components/ds/page'
import { Panel, Split } from '../../../components/ds/panel'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { trLaunch } from '../../../lib/i18n/glossary-launch'
import { getT } from '../../../lib/i18n/server'
import { ruleName } from '../../../lib/i18n/rule-name'
import { pageTitle } from '../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Lansare')
}

const KIND = { transport: 'ln.kind.transport', accommodation: 'ln.kind.accommodation', fast_lane: 'ln.kind.fast_lane', merch: 'ln.kind.merch' } as const

type Params = PageProps<'/consola/lansare'>['searchParams']

/** The draft the address asks for (or the newest one) and its checklist, read at the moment of the request. */
async function load(searchParams: Params) {
  await connection() // drafts, rules and the checklist change at runtime
  const raw = (await searchParams).cod
  const wanted = Array.isArray(raw) ? raw[0] : raw
  const store = await readStore()
  const drafts = listDrafts(store)
  const draft = (wanted ? getDraft(store, `launch:${wanted}`) : null) ?? drafts[0] ?? null
  if (!draft) return null
  const live = launchReadiness(store, draft.id)
  if (!live.ok) return null
  return { drafts, draft, r: live.value, published: draft.status === 'publicat' }
}

/** The numbers of the draft, under the header: how much of the checklist is done, the tickets read, what still waits for a person. */
async function Kpis({ searchParams }: { searchParams: Params }) {
  const d = await load(searchParams)
  if (!d) return null
  const { t } = await getT()
  const { draft, r } = d
  return (
    <StatRow
      kpi
      stats={[
        { art: 'tasks', label: t('ln.check'), value: `${r.checklist.filter((c) => c.done).length} / ${r.checklist.length}`, hint: d.published ? t('ln.status.published') : t('ln.status.ready') },
        { art: 'ticket', label: t('ln.tickets'), value: draft.products.length, hint: draft.ticket_errors.length > 0 ? t('ln.tickets.bad', { n: draft.ticket_errors.length }) : t('ln.tickets.good', { n: draft.products.length }) },
        { art: 'report', label: t('ln.rules'), value: r.pending_rules.length },
        { art: 'shield', label: t('ln.conflicts'), value: r.conflicts.length },
      ]}
    />
  )
}

/** The context panel: which draft this is, the checklist before publishing, and the one action of the page, publishing. */
async function Aside({ searchParams }: { searchParams: Params }) {
  const d = await load(searchParams)
  const { t, lang } = await getT()
  if (!d) {
    return (
      <Panel title={t('ln.check')} titleId="lista">
        <p className="ds-subtitle">{t('ln.none')}</p>
      </Panel>
    )
  }
  const { drafts, draft, r, published } = d
  return (
    <Panel
      title={t('ln.check')}
      titleId="lista"
      subtitle={
        <span className="flex flex-wrap items-center gap-2">
          <strong className="text-ink">{draft.event}</strong>
          <Badge tone={published ? 'success' : 'warn'}>{published ? t('ln.status.published') : t('ln.status.ready')}</Badge>
          <Badge>{t('ln.shop', { code: draft.store_code })}</Badge>
          <span>{t('ln.organizer', { name: draft.organizer })}</span>
        </span>
      }
    >
      {drafts.length > 1 && (
        <p className="ds-body">
          {t('ln.others')}{' '}
          {drafts.filter((x) => x.id !== draft.id).map((x) => (
            <Link key={x.id} className="mr-3 ds-link" href={`/consola/lansare?cod=${encodeURIComponent(x.store_code)}`}>{x.event}</Link>
          ))}
        </p>
      )}
      <ul className="grid gap-2">
        {r.checklist.map((c) => (
          <li key={c.key} className="ds-tile" data-tone={c.done ? undefined : 'warn'}>
            <span className="flex flex-wrap items-center gap-2">
              <span className="ds-title">{trLaunch(lang, c.label)}</span>
              <Badge tone={c.done ? 'success' : 'warn'}>{c.done ? t('ln.check.done') : t('ln.check.open')}</Badge>
            </span>
            <span className="ds-body">{trLaunch(lang, c.detail)}</span>
          </li>
        ))}
      </ul>
      <p className="ds-subtitle">
        {t('ln.limit')} <Badge tone="accent">{r.ticket_limit}</Badge>{' '}
        <span className="text-ink-3">{r.ticket_limit_source === 'regulament' ? t('ln.limit.rule') : t('ln.limit.default')}</span>
      </p>
      <div className="ds-asideblock">
        <p className="ds-asideblock-title">{t('td.aside.quick')}</p>
        {published ? (
          <div className="flex flex-wrap items-center gap-3">
            <Badge tone="success">{t('ln.published')}</Badge>
            <ButtonLink href={`/magazin?magazin=${encodeURIComponent(draft.store_code)}`}>{t('ln.openShop')}</ButtonLink>
          </div>
        ) : (
          <>
            <form action={publishAction}>
              <input type="hidden" name="id" value={draft.id} />
              <Button type="submit" disabled={!r.ready}>{t('ln.publish')}</Button>
            </form>
            {!r.ready && <p className="ds-body">{t('ln.cannot', { what: r.open.map((c) => trLaunch(lang, c.label).toLowerCase()).join(', ') })}</p>}
          </>
        )}
      </div>
    </Panel>
  )
}

async function Result({ searchParams }: { searchParams: Params }) {
  const d = await load(searchParams)
  if (!d) return null
  const { t, lang } = await getT()
  const { draft, r } = d

  return (
    <>
      <Panel
        titleId="produse"
        title={<>{t('ln.tickets')} <Badge>{t('ln.tickets.good', { n: draft.products.length })}</Badge> {draft.ticket_errors.length > 0 && <Badge tone="error">{t('ln.tickets.bad', { n: draft.ticket_errors.length })}</Badge>}</>}
        subtitle={t('ln.synthetic')}
      >
        {draft.products.length > 0 && (
          <Table bare>
            <thead>
              <tr>
                <Th>{t('ln.th.line')}</Th>
                <Th>{t('ln.th.ticket')}</Th>
                <Th>{t('ln.th.price')}</Th>
                <Th>{t('ln.th.fee')}</Th>
                <Th>{t('ln.th.stock')}</Th>
                <Th>{t('ln.th.days')}</Th>
                <Th>{t('ln.th.rates')}</Th>
                <Th>{t('ln.th.starts')}</Th>
              </tr>
            </thead>
            <tbody>
              {draft.products.map((p) => (
                <tr key={p.sku}>
                  <Td role="detail">{p.line}</Td>
                  <Td role="primary">{p.name}</Td>
                  <Td role="value">{formatRonIn(lang, p.price)}</Td>
                  <Td role="meta" labelled>{formatRonIn(lang, Math.round(p.fee_amount * 100))}</Td>
                  <Td role="meta" labelled>{p.stock}</Td>
                  <Td role="detail">{p.nr_of_days}</Td>
                  <Td role="detail">{p.installments_max_count ?? '-'}</Td>
                  <Td role="meta" labelled>{showDateIn(lang, p.starts_on)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        {[...draft.ticket_errors, ...draft.product_errors].length > 0 && (
          <div className="grid gap-2">
            {draft.ticket_errors.map((e) => (
              <p key={`t${e.line}`} role="alert" className="text-sm text-scarlet-ink">{t('ln.err.tickets', { line: e.line, message: trLaunch(lang, e.message) })}</p>
            ))}
            {draft.product_errors.map((e) => (
              <p key={`p${e.line}`} role="alert" className="text-sm text-scarlet-ink">{t('ln.err.products', { line: e.line, message: trLaunch(lang, e.message) })}</p>
            ))}
          </div>
        )}
        {draft.benefits.length > 0 && (
          <div className="grid gap-2">
            <p className="ds-title">{t('ln.more', { n: draft.benefits.length })}</p>
            <Table bare>
              <thead>
                <tr>
                  <Th>{t('ln.th.line')}</Th>
                  <Th>{t('ln.th.product')}</Th>
                  <Th>{t('ln.th.kind')}</Th>
                  <Th>{t('ln.th.price')}</Th>
                  <Th>{t('ln.th.stock')}</Th>
                </tr>
              </thead>
              <tbody>
                {draft.benefits.map((b) => (
                  <tr key={b.line}>
                    <Td role="detail">{b.line}</Td>
                    <Td role="primary">{b.name}</Td>
                    <Td role="meta">{b.kind in KIND ? t(KIND[b.kind as keyof typeof KIND]) : b.kind}</Td>
                    <Td role="value">{formatRonIn(lang, b.value)}</Td>
                    <Td role="meta" labelled>{b.stock}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        )}
      </Panel>

      {/* nothing waiting, nothing contradicting: no heading for it (the checklist already says so) */}
      {r.pending_rules.length > 0 && (
        <Panel titleId="reguli" title={<>{t('ln.rules')} <Badge tone="warn">{r.pending_rules.length}</Badge></>}>
          <div className="ds-numlist">
            {r.pending_rules.map((rule) => (
              <div key={rule.id} className="ds-tile">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="accent">{rule.value}</Badge>
                  <Badge title={rule.key}>{ruleName(t, rule.key)}</Badge>
                </div>
                <blockquote className="ds-quote">„{rule.source_sentence}”</blockquote>
                <div className="mt-1 flex flex-wrap gap-2">
                  <form action={confirmRuleAction}>
                    <input type="hidden" name="id" value={rule.id} />
                    <Button type="submit">{t('ln.confirm')}</Button>
                  </form>
                  <ButtonLink variant="ghost" href="/consola/juridic">{t('ln.openJuridic')}</ButtonLink>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}

      {r.conflicts.length > 0 && (
        <Panel titleId="contradictii" title={<>{t('ln.conflicts')} <Badge tone="warn">{r.conflicts.length}</Badge></>}>
          <div className="ds-numlist">
            {r.conflicts.map((c) => (
              <div key={c.id} className="ds-tile" data-tone="warn">
                <p className="ds-title">{t('ln.conflict.same')} <Badge title={c.key}>{ruleName(t, c.key)}</Badge></p>
                <ul className="grid gap-3">
                  {c.rules.map((x) => (
                    <li key={x.id} className="grid justify-items-start gap-1 text-sm">
                      <Badge tone="accent">{x.value}</Badge>
                      <blockquote className="ds-quote">„{x.source_sentence}”</blockquote>
                      <form action={rejectRuleAction}>
                        <input type="hidden" name="id" value={x.id} />
                        <Button type="submit" variant="ghost">{t('ln.reject')}</Button>
                      </form>
                    </li>
                  ))}
                </ul>
                <p className="ds-body">{t('ln.conflict.note')}</p>
              </div>
            ))}
          </div>
        </Panel>
      )}
    </>
  )
}

async function Header() {
  const { t } = await getT()
  return <PageHeader title={t('ln.title')} subtitle={<Intro text={t('ln.sub')} more={t('calm.about')} />} />
}

async function Txt({ k }: { k: Key }) {
  const { t } = await getT()
  return <>{t(k)}</>
}

export default function Lansare({ searchParams }: PageProps<'/consola/lansare'>) {
  return (
    <div className="ds-tpage">
      <Suspense fallback={null}>
        <Header />
      </Suspense>
      <Suspense fallback={null}>
        <Kpis searchParams={searchParams} />
      </Suspense>
      <Split
        aside={
          <Suspense fallback={null}>
            <Aside searchParams={searchParams} />
          </Suspense>
        }
      >
        <Panel art="report" titleId="texte" title={<Suspense fallback={null}><Txt k="ln.texts" /></Suspense>}>
          <LaunchForm />
        </Panel>
        <Suspense fallback={<PageSkeleton />}>
          <Result searchParams={searchParams} />
        </Suspense>
      </Split>
    </div>
  )
}
