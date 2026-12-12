import Link from 'next/link'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { ActionForm } from '../../../../../components/studio/action-form'
import { Badge } from '../../../../../components/ui/badge'
import { Table, Td, Th } from '../../../../../components/ui/table'
import { myLoop } from '../../../../../domain/bucla/me'
import { getCampaign } from '../../../../../domain/clipuri/campaign'
import { participantPage } from '../../../../../domain/clipuri/leaderboard'
import { PLATFORM_LABEL } from '../../../../../domain/clipuri/types'
import { formatDate, formatNumber } from '../../../../../lib/i18n/lang'
import { getT } from '../../../../../lib/i18n/server'
import { requireView } from '../../../../../lib/session'
import { readStore } from '../../../../../twin/request'
import { getMyLinkAction } from './actions'
import { PageSkeleton } from '../../../../../components/ds/skeleton'
import { Breadcrumb, Page } from '../../../../../components/ds/page'
import { pageTitle } from '../../../../../lib/i18n/titles'
import { tr } from '../../../../../lib/i18n/glossary-pages'

export async function generateMetadata() {
  return pageTitle('Participant')
}

async function Content({ params }: { params: PageProps<'/campanii/[id]/participant/[fanId]'>['params'] }) {
  await connection() // views change at every reading
  const { id, fanId } = await params
  const store = await readStore()
  await requireView(store, { page: 'participant', fanId: decodeURIComponent(fanId) })
  const campaign = getCampaign(store, decodeURIComponent(id))
  const page = campaign ? participantPage(store, campaign.id, decodeURIComponent(fanId)) : null
  if (!campaign || !page) notFound()
  const base = `/campanii/${encodeURIComponent(campaign.id)}`
  const { t, lang } = await getT()
  const n = (x: number) => formatNumber(lang, x)
  const loop = myLoop(store, campaign.id, page.fan_id)

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <section>
        <Breadcrumb items={[{ label: campaign.title, href: base }, { label: page.display_name }]} />
        <h1 className="ds-pagehead-title">{page.display_name}</h1>
        {page.simulated && <p className="mt-2"><Badge tone="warn">{t('cp.simViews')}</Badge></p>}
      </section>

      <section className="ds-stats">
        <div className="ds-card ds-stat">
          <p className="ds-eyebrow">{t('cp.me.rank')}</p>
          <p className="ds-stat-value">{page.rank ?? t('cp.me.noRank')}</p>
          {page.prize && <p className="ds-body">{t('cp.me.prize', { prize: page.prize })}</p>}
          {page.rank === null && <p className="ds-body">{t('cp.none')}</p>}
        </div>
        <div className="ds-card ds-stat">
          <p className="ds-eyebrow">{t('cp.me.views')}</p>
          <p className="ds-stat-value">{n(page.total_views)}</p>
          <p className="ds-body ds-num">{page.eligible_clips === 1 ? t('cp.me.fromClips.one') : t('cp.me.fromClips.many', { n: page.eligible_clips })}</p>
        </div>
        <div className="ds-card ds-stat">
          <p className="ds-eyebrow">{t('cp.me.code')}</p>
          <p className="ds-stat-value select-all">{page.code}</p>
          <p className="ds-body ds-num">{page.tickets_brought === 1 ? t('cp.me.brought.one') : t('cp.me.brought.many', { n: page.tickets_brought })}. {t('cp.me.codeNote')}</p>
        </div>
      </section>

      <section aria-labelledby="conturi">
        <h2 id="conturi" className="ds-section-title mb-2">{t('cp.me.accounts')}</h2>
        <ul className="ds-subtitle grid gap-1">
          {page.accounts.map((a) => (
            <li key={a.id}>
              {PLATFORM_LABEL[a.platform]} {a.handle}{' '}
              {a.provider === 'simulated' ? <Badge>{t('cp.acc.sim')}</Badge> : <Badge tone={a.verified ? 'success' : 'warn'}>{t(a.verified ? 'cp.acc.verified' : 'cp.acc.unverified')}</Badge>}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="clipuri">
        <h2 id="clipuri" className="ds-section-title mb-2">{t('cp.me.clips')}</h2>
        {page.clips.length === 0 ? (
          <p className="ds-subtitle">{t('cp.me.noClips')}</p>
        ) : (
          <Table phoneLimit={10}>
            <thead>
              <tr>
                <Th>{t('cp.me.col.clip')}</Th>
                <Th num>{t('cp.col.views')}</Th>
                <Th num>{t('cp.col.change')}</Th>
                <Th>{t('cp.me.col.state')}</Th>
              </tr>
            </thead>
            <tbody>
              {page.clips.map((c) => (
                <tr key={c.id}>
                  <Td role="primary">
                    <a className="ds-link" href={c.url}>{PLATFORM_LABEL[c.platform]} {c.handle}</a>
                    {c.published_at && <span className="ds-body block font-normal">{t('cp.me.posted', { date: formatDate(lang, c.published_at, 'UTC') })}</span>}
                    {c.simulated && <Badge className="mt-1">{t('cp.me.simulated')}</Badge>}
                  </Td>
                  <Td num role="value">{c.unread ? t('cp.me.unread') : n(c.views)}</Td>
                  <Td num role="meta" labelled>{c.growth > 0 ? `+${n(c.growth)}` : '0'}</Td>
                  <Td role="meta">
                    {c.eligible ? (
                      <Badge tone="success">{t('cp.me.counted')}</Badge>
                    ) : (
                      <>
                        <Badge tone="warn">{t('cp.me.notCounted')}</Badge>
                        <ul className="ds-body mt-1 grid gap-1">
                          {c.reasons.map((r) => (
                            <li key={r}>{tr(lang, r)}</li>
                          ))}
                        </ul>
                      </>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </section>
      <section aria-labelledby="bucla" className="grid gap-3" data-testid="participant-bucla">
        <div>
          <h2 id="bucla" className="ds-section-title">{t('bu.me.title')}</h2>
          <p className="ds-subtitle">{t('bu.me.note')}</p>
        </div>
        {loop.clips.length === 0 ? (
          <p className="ds-subtitle">{t('bu.me.none')}</p>
        ) : (
          <ul className="grid gap-3">
            {loop.clips.map((c) => (
              <li key={c.clip_id} className="grid gap-2 rounded-ctl border border-edge p-3" data-clip={c.clip_id}>
                <p className="font-semibold">{c.artist} · {c.song}</p>
                {c.link ? (
                  <>
                    <p className="text-sm">{t('bu.me.yours')}: <a className="ds-link" href={`/c/${c.link.code}`} data-testid="my-link">{`/c/${c.link.code}`}</a></p>
                    <p className="text-sm text-ink-3">{t('bu.me.brought', { opens: c.link.opens, carts: c.link.carts, orders: c.link.orders })}</p>
                  </>
                ) : (
                  <ActionForm action={getMyLinkAction} submit={t('bu.me.get')} variant="ghost">
                    <input type="hidden" name="clip" value={c.clip_id} />
                    <input type="hidden" name="fan" value={page.fan_id} />
                  </ActionForm>
                )}
              </li>
            ))}
          </ul>
        )}
        {loop.standing?.perk?.status === 'acordat' && <p className="text-sm" data-testid="my-perk"><Badge tone="success">{t('bu.me.perk', { by: loop.standing.perk.decided_by })}</Badge></p>}
        {loop.standing?.proposed && <p className="text-sm text-ink-3" data-testid="my-perk-wait">{t('bu.me.perkWait')}</p>}
      </section>
      <p className="ds-subtitle">
        <Link className="ds-link" href={base}>{t('cp.me.toBoard')}</Link>
        {' · '}
        <Link className="ds-link" href={`${base}/inscriere?fan=${encodeURIComponent(page.fan_id)}`}>{t('cp.me.toAccounts')}</Link>
      </p>
    </div>
  )
}

export default function Participant({ params }: PageProps<'/campanii/[id]/participant/[fanId]'>) {
  return (
    <Page width="page">
      <Suspense fallback={<PageSkeleton />}>
        <Content params={params} />
      </Suspense>
    </Page>
  )
}
