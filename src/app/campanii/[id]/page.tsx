import Link from 'next/link'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Badge } from '../../../components/ui/badge'
import { ButtonLink } from '../../../components/ui/button'
import { Card } from '../../../components/ui/card'
import { Table, Td, Th } from '../../../components/ui/table'
import { getCampaign } from '../../../domain/clipuri/campaign'
import { lastReadAt, leaderboard } from '../../../domain/clipuri/leaderboard'
import { PLATFORM_LABEL, type Campaign, type Prize } from '../../../domain/clipuri/types'
import type { Key, TFn } from '../../../lib/i18n'
import { formatDate, formatNumber, formatTime, type Lang } from '../../../lib/i18n/lang'
import { getT } from '../../../lib/i18n/server'

const KIND: Record<string, Key> = { interviu: 'cp.kind.interviu', scena: 'cp.kind.scena', altul: 'cp.kind.altul' }
import { LiveBar } from '../../../components/live/live-bar'
import { liveHead } from '../../../domain/live/since'
import { canView } from '../../../domain/acces/access'
import { currentAccess } from '../../../lib/session'
import { readStore } from '../../../twin/request'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { Page } from '../../../components/ds/page'
import { pageTitle } from '../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Campanie de clipuri')
}

function places(p: Prize, t: TFn): string {
  if (p.place_from === p.place_to) return t('cp.place.one', { a: p.place_from })
  return p.place_to === p.place_from + 1 ? t('cp.place.two', { a: p.place_from, b: p.place_to }) : t('cp.place.range', { a: p.place_from, b: p.place_to })
}

function Rules({ c, t, lang }: { c: Campaign; t: TFn; lang: Lang }) {
  const r = c.rules
  const day = (iso: string) => formatDate(lang, iso, 'UTC')
  return (
    <ul className="ds-subtitle grid list-disc gap-2 pl-5">
      <li>{t('cp.rule.post', { platforms: r.platforms.map((p) => PLATFORM_LABEL[p]).join(', ') })}</li>
      <li>{t('cp.rule.tags', { tags: r.hashtags.map((h) => `#${h}`).join(` ${t('cp.and')} `) })}</li>
      <li>{t('cp.rule.window', { from: day(r.starts_at), to: day(r.ends_at) })}</li>
      <li>{t('cp.rule.min', { n: formatNumber(lang, r.min_views_per_clip) })}</li>
      <li>{t('cp.rule.age', { n: r.min_age })}</li>
      <li>{t('cp.rule.label')}</li>
      {c.allow_fan_footage && <li>{t('cp.rule.footage')}</li>}
    </ul>
  )
}

async function Content({ params }: { params: PageProps<'/campanii/[id]'>['params'] }) {
  await connection() // views and the ranking change at every reading
  const { id } = await params
  const { t, lang } = await getT()
  const store = await readStore()
  const campaign = getCampaign(store, decodeURIComponent(id))
  if (!campaign) notFound()
  const rows = leaderboard(store, campaign.id, new Date())
  const last = lastReadAt(store, campaign.id)
  const ranked = new Set(rows.map((r) => r.fan_id))
  const simulated = [...store.accounts.values()].some((a) => ranked.has(a.fan_id) && a.provider === 'simulated')
  const here = `/campanii/${encodeURIComponent(campaign.id)}`
  const access = await currentAccess()
  const n = (x: number) => formatNumber(lang, x)
  const open = campaign.status !== 'ended'

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <LiveBar role="client" initialSeq={liveHead(store)} />
      <section>
        <div className="flex flex-wrap items-center gap-2">
          <span className="ds-eyebrow">{campaign.event_name}</span>
          {campaign.status === 'live' ? <Badge tone="success">{t('cp.status.live')}</Badge> : <Badge>{t(campaign.status === 'draft' ? 'cp.status.draft' : 'cp.status.ended')}</Badge>}
        </div>
        <h1 className="ds-pagehead-title mt-2 text-balance">{campaign.title}</h1>
        <p className="ds-pagehead-sub mt-2">{t('cp.lead', { event: campaign.event_name })}</p>
        {/* the organiser's name may end in its own punctuation, so no full stop is added after it */}
        <p className="ds-body mt-1">{t('cp.organizer', { name: campaign.organizer })}</p>
        {open && (
          <div className="ds-paybar mt-4" data-plain>
            <ButtonLink href={`${here}/inscriere`} size="lg" className="ds-paybar-go">{t('cp.join')}</ButtonLink>
          </div>
        )}
      </section>

      <section aria-labelledby="premii" className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 id="premii" className="ds-section-title mb-3">{t('cp.prizes')}</h2>
          <ul className="ds-subtitle grid gap-2">
            {campaign.prizes.map((p) => (
              <li key={`${p.place_from}-${p.benefit_id}`} className="flex flex-wrap items-baseline gap-2">
                <span className="font-semibold text-ink">{places(p, t)}</span>
                <span>{p.label}</span>
                {store.benefits.get(p.benefit_id)?.example && <Badge>{t('cp.example')}</Badge>}
              </li>
            ))}
          </ul>
          <p className="ds-body mt-3">{t('cp.exampleNote')}</p>
        </Card>
        <Card>
          <h2 className="ds-section-title mb-3">{t('cp.rules')}</h2>
          <Rules c={campaign} t={t} lang={lang} />
        </Card>
      </section>

      <section aria-labelledby="top">
        <div className="mb-3 grid gap-1">
          <h2 id="top" className="ds-section-title">{t('cp.top')}</h2>
          <p className="ds-body flex flex-wrap items-center gap-2">
            <span>{t('cp.lastRead', { when: last ? `${formatDate(lang, last)}, ${formatTime(lang, last)}` : t('cp.noRead') })}</span>
            {simulated && <Badge tone="warn">{t('cp.simViews')}</Badge>}
          </p>
        </div>
        {rows.length === 0 ? (
          <p className="ds-subtitle">{t('cp.none')}</p>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>{t('cp.col.rank')}</Th>
                <Th>{t('cp.col.name')}</Th>
                <Th num>{t('cp.col.views')}</Th>
                <Th num>{t('cp.col.change')}</Th>
                <Th num>{t('cp.col.clips')}</Th>
                <Th num>{t('cp.col.accounts')}</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.fan_id}>
                  <Td role="detail" className="font-semibold">{r.rank}</Td>
                  <Td role="primary">
                    <span className="ds-num mr-2 text-ink-3 sm:hidden">{r.rank}.</span>
                    {canView(store, access, { page: 'participant', fanId: r.fan_id }, new Date()) ? <Link className="ds-link" href={`${here}/participant/${encodeURIComponent(r.fan_id)}`}>{r.display_name}</Link> : r.display_name}
                  </Td>
                  <Td num role="value">{n(r.total_views)}</Td>
                  <Td num role="meta" labelled>{r.growth_last_sync > 0 ? `+${n(r.growth_last_sync)}` : '0'}</Td>
                  <Td num role="meta" labelled>{r.eligible_clips}</Td>
                  <Td num role="meta" labelled>{r.accounts}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <p className="ds-body mt-3">{t('cp.invented')}</p>
      </section>

      <section aria-labelledby="material">
        <h2 id="material" className="ds-section-title mb-3">{t('cp.material')}</h2>
        {campaign.materials.length === 0 ? (
          <p className="ds-subtitle">{t('cp.material.none')}</p>
        ) : (
          <ul className="ds-subtitle grid gap-2">
            {campaign.materials.map((m) => (
              <li key={m.id}>
                <a className="ds-link" href={m.url}>{m.title}</a> <span>({m.kind in KIND ? t(KIND[m.kind]) : m.kind})</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

export default function Campanie({ params }: PageProps<'/campanii/[id]'>) {
  return (
    <Page width="page">
      <Suspense fallback={<PageSkeleton />}>
        <Content params={params} />
      </Suspense>
    </Page>
  )
}
