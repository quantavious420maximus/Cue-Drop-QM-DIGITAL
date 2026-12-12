import Image from 'next/image'
import { frontrowView } from '../../../lib/frontrow/render'
import { headers } from 'next/headers'
import { connection } from 'next/server'
import Link from 'next/link'
import { Suspense } from 'react'
import { Badge } from '../../../components/ds/badge'
import { Button, ButtonLink } from '../../../components/ds/button'
import { Card } from '../../../components/ds/card'
import { EmptyState } from '../../../components/ds/empty-state'
import { StaticRow } from '../../../components/ds/list-row'
import { Notice, Page, PageHeader } from '../../../components/ds/page'
import { Sheet, ProfileTabs } from '../../../components/frontrow/sheet'
import { Heading, Level } from '../../../components/frontrow/screen'
import { icons } from '../../../components/frontrow/icons'
import { picture, portrait } from '../../../domain/frontrow/catalog'
import { rankArtist } from '../../../domain/frontrow/leaderboard'
import { bucharestDay } from '../../../domain/frontrow/periods'
import { LinkAccountForm } from '../../../components/frontrow/feed-parts'
import { AccreditationCard, MissionCard, ModelTag, ProofLink, StatusBadge, type AccreditationShown } from '../../../components/frontrow/parts'
import type { Key } from '../../../lib/i18n'
import { accreditationState } from '../../../domain/acreditari/lookup'
import { zoneNameOf } from '../../../domain/acreditari/zones'
import { accreditationsOfFan } from '../../../domain/frontrow/accreditation'
import { balanceOf } from '../../../domain/frontrow/journal'
import { fanDashboard } from '../../../domain/frontrow/queries'
import { rememberedFan } from '../../../lib/frontrow/session'
import { CopyRef } from '../../../components/frontrow/copy-ref'
import { currentRoleClaim } from '../../../lib/session'
import { bindingOfFan, buyerEmailOf, maskEmail } from '../../../domain/frontrow/binding'
import { ticketsOfBuyer } from '../../../domain/frontrow/holder'
import { LangProvider } from '../../../lib/i18n/client'
import { trFrontrow } from '../../../lib/i18n/glossary-frontrow'
import { formatDate, formatNumber } from '../../../lib/i18n/lang'
import { getT } from '../../../lib/i18n/server'
import { pageTitle } from '../../../lib/i18n/titles'
import { qrSvg } from '../../../lib/qr'
import { leaveFanAction } from '../actions'

/** The address of the personal link: the page's own host (the app is one site), https unless it is a local run. */
async function originOf(): Promise<string> {
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost'
  const proto = h.get('x-forwarded-proto') ?? (/^(localhost|127\.0\.0\.1)/.test(host) ? 'http' : 'https')
  return `${proto}://${host}`
}

export async function generateMetadata() {
  return pageTitle('Panoul meu')
}

async function Panel() {
  await connection()
  const { t, lang } = await getT()
  const now = new Date()
  const { store, state, member } = await frontrowView()
  const claim = await currentRoleClaim()
  const view = member?.fanId ? fanDashboard(state, member.fanId, now) : null
  if (!view) {
    return (
      <Page width="form">
        <PageHeader title={t('fr.me.title')} subtitle={t('fr.me.needEnter')} />
        <ButtonLink href="/frontrow/intra" size="lg">{t('fr.land.enter')}</ButtonLink>
      </Page>
    )
  }

  // the demo accreditation of each approved ticket, meet and greet or backstage request: read from Scena's list, drawn with its own QR
  const badges = new Map<string, AccreditationShown>()
  for (const [requestId, a] of accreditationsOfFan(store, view.fan.id)) badges.set(requestId, { code: a.code, qr: await qrSvg(a.code), state: accreditationState(a, now), zones: a.zones.map((z) => zoneNameOf(store, z)), validUntil: a.valid_until })
  const n = (x: number) => formatNumber(lang, x)
  const link = `${await originOf()}/frontrow/r/${view.referral.code}`
  // the tie to a client account, and the tickets of that account, worked out from the orders in the store
  const binding = bindingOfFan(state, view.fan.id)
  const buyer = buyerEmailOf(claim)
  const mineAccount = !!binding && buyer === binding.email
  const tickets = binding ? ticketsOfBuyer(store, binding.email) : []
  // this browser also entered with a code as another profile: the account already has one, so the two are never merged (and neither loses a point)
  const otherProfile = binding && buyer ? await rememberedFan(state) : null
  const ro = lang === 'ro'
  const follows = state.artists.filter(a => view.fan.following?.includes(a.id))
  const place = rankArtist(state, state.artists.map(a => a.id), {kind:'month',key:bucharestDay(now).slice(0,7)}).find(r => r.fanId === view.fan.id)
  const handle = state.socialLinks.find(l => l.fanId === view.fan.id)?.handle ?? view.fan.id
  return (
    <Page width="narrow">
      <Heading title={ro ? 'Profil' : 'Profile'} state={state} me={view.fan.id} ro={ro}>
        <Sheet label={ro ? 'Setări' : 'Settings'} button={icons.settings}>
          <div className="grid gap-3">
            <a href="#contul">{ro ? 'Concerte și check-in' : 'Concerts and check-in'} ›</a>
            <a href="#leaga-contul">{ro ? 'Conturi conectate' : 'Linked accounts'} ›</a>
            <a href="#istoric">{ro ? 'Istoric puncte' : 'Points history'} ›</a>
            <Link href="/frontrow/studio">Fan Studio ›</Link>
          </div>
      <h2 id="leaga-contul" className="ds-section-title mt-6 mb-2">{t('fr.link.title')}</h2>
      <Card className="grid gap-3 p-5" data-testid="social-links">
        <p className="ds-subtitle">{t('fr.link.lead')}</p>
        {state.socialLinks.filter((l) => l.fanId === view.fan.id).length === 0 ? (
          <p className="ds-body" data-testid="links-none">{t('fr.link.none')}</p>
        ) : (
          <ul className="grid gap-1" data-testid="links-list">
            {state.socialLinks.filter((l) => l.fanId === view.fan.id).map((l) => (
              <li key={l.id} className="grid gap-0.5" data-testid={`link-${l.network}`}>
                <span className="ds-subtitle">{t('fr.link.line', { network: t(`fr.host.${l.network}`), handle: l.handle })}</span>
                <span className="ds-body">{t('fr.feed.sim')}</span>
              </li>
            ))}
          </ul>
        )}
        <LinkAccountForm />
      </Card>

      <h2 id="contul" className="ds-section-title mt-6 mb-2">{t('fr.acct.title')}</h2>
      <Card className="grid gap-2 p-5" data-testid="account">
        {binding ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="ok">{t('fr.acct.tied')}</Badge>
              <Badge tone={tickets.length > 0 ? 'brand' : 'neutral'} data-testid="account-holder">{tickets.length > 0 ? t('fr.acct.hasTicket') : t('fr.acct.noTicket')}</Badge>
            </div>
            <p className="ds-subtitle" data-testid="account-mail">{t('fr.acct.tiedTo', { email: maskEmail(binding.email) })}</p>
            <p className="ds-body">{t('fr.acct.tiedNote')}</p>
            {tickets.length > 0 ? (
              mineAccount ? (
                <ul className="grid gap-1" data-testid="account-tickets">
                  {tickets.map((tk) => (
                    <li key={tk.barcode}>
                      <Link href={`/bilet/${encodeURIComponent(tk.barcode)}`} className="ds-link">{t('fr.acct.ticketLink', { name: tk.name, code: tk.barcode })}</Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="ds-body">{t('fr.acct.ticketsHidden', { n: tickets.length })}</p>
              )
            ) : (
              <p className="ds-body">
                {t('fr.acct.noTicketBody')} <Link href="/demo/client" className="ds-link">{t('fr.acct.toClient')}</Link>
              </p>
            )}
            {otherProfile && (
              <Notice tone="warn" data-testid="two-profiles">
                {t('fr.acct.both', { name: otherProfile.name, n: balanceOf(state.journal, otherProfile.id) })}
              </Notice>
            )}
          </>
        ) : (
          <>
            <Badge tone="neutral">{t('fr.acct.notTied')}</Badge>
            <p className="ds-subtitle">{t('fr.acct.howTo')}</p>
            <p className="ds-body" data-testid="account-howto">{t('fr.acct.howToSteps')}</p>
            <ButtonLink href="/demo/client" variant="secondary">{t('fr.acct.toClient')}</ButtonLink>
          </>
        )}
      </Card>

          <section id="istoric">
            <p>{t('fr.me.held')} · {view.held} / {t('fr.me.available')} · {view.available}</p>
            <p data-testid="ref-count">{t('fr.me.refCount',{n:view.referral.friends,m:view.referral.paid})}</p>
      <h2 className="ds-section-title mt-6 mb-2">{t('fr.me.ranks')}</h2>
      {view.ranks.length === 0 ? (
        <p className="ds-subtitle">{t('fr.me.ranksEmpty')}</p>
      ) : (
        <Card className="grid gap-2 p-5" data-testid="ranks">
          {view.ranks.map((r) => (
            <p key={r.artist.id} className="ds-subtitle ds-num">
              <span className="font-semibold">{r.artist.name}</span>: {t('fr.me.rankLine', { rank: r.rank, n: r.of, points: r.points })}
            </p>
          ))}
        </Card>
      )}

      <h2 className="ds-section-title mt-6 mb-2">{t('fr.me.open')}</h2>
      {view.openMissions.length === 0 ? (
        <p className="ds-subtitle">{t('fr.me.openEmpty')}</p>
      ) : (
        <div className="grid gap-3">
          {view.openMissions.map((r) => (
            <MissionCard key={r.mission.id} row={r} t={t} lang={lang} href={`/frontrow/misiuni/${r.mission.id}`} />
          ))}
        </div>
      )}

      <h2 className="ds-section-title mt-6 mb-2">{t('fr.me.where')}</h2>
      <p className="ds-body mb-2">{t('fr.me.whereNote')}</p>
      {view.recent.length === 0 ? (
        <p className="ds-subtitle">{t('fr.me.whereEmpty')}</p>
      ) : (
        <Card className="grid gap-1 p-2" data-testid="journal">
          {view.recent.map(({ entry, about, who, artist }) => (
            <StaticRow key={entry.id} data-testid="journal-line">
              <div className="flex items-start justify-between gap-3">
                <span className="grid min-w-0 gap-0.5">
                  <span className="ds-title">{t(`fr.reason.${entry.reason}` as Key, { rank: entry.rank ?? 0 })}</span>
                  <span className="ds-body">
                    {[artist?.name, about ? trFrontrow(lang, about) : '', who].filter(Boolean).join(' · ')}
                  </span>
                  <span className="ds-body">{formatDate(lang, entry.at)}</span>
                </span>
                <span className="ds-title ds-num shrink-0" data-tone={entry.delta < 0 ? 'neg' : 'pos'}>{entry.delta > 0 ? `+${n(entry.delta)}` : n(entry.delta)}</span>
              </div>
            </StaticRow>
          ))}
        </Card>
      )}

      {view.fan.codeHash !== '' && (
        <Card className="mt-6 grid gap-1 p-5">
          <p className="ds-title">{t('fr.me.code')}</p>
          <p className="ds-body">{t('fr.me.codeNote')}</p>
        </Card>
      )}
      <form action={leaveFanAction} className="mt-4">
        <Button type="submit" variant="quiet" data-testid="leave">{buyer ? t('fr.me.backToClient') : t('fr.me.out')}</Button>
      </form>
      {buyer && <p className="ds-body mt-1">{t('fr.me.stayNote')}</p>}
          </section>
        </Sheet>
      </Heading>
      <div className="flex items-center gap-4 mb-4">
        <Image unoptimized width={96} height={96} decoding="async" loading="lazy" className="rounded-full object-cover size-[68px]" src={picture('fAndrei', 96)} alt="" />
        <div><strong className="text-xl">{view.fan.name}</strong> <span className="ds-body">@{handle}</span>
          <Link className="fr-meta mt-2" href="/frontrow/feed">{follows.map(a => <Image unoptimized width={96} height={96} decoding="async" loading="lazy" className="fr-avatar" key={a.id} src={picture(portrait(a.name), 96)} alt={a.name} />)}
            {follows.length} {ro ? 'artiști urmăriți' : 'artists followed'}</Link>
        </div>
      </div>
      <Level state={state} me={view.fan.id} ro={ro}>
        <div className="fr-stats">
          <div><strong>{n(view.balance)}</strong>{ro ? 'puncte' : 'points'}</div>
          <div><strong>{n(view.submissions.reduce((sum,r) => sum + (r.submission.views ?? 0),0))}</strong>{ro ? 'views aduse' : 'views'}</div>
          <Link href="/frontrow/clasament"><strong>{place ? '#' + place.rank : '—'}</strong>{ro ? 'în clasament' : 'rank'}</Link>
        </div>
      </Level>
      <ProfileTabs posts={<>
      {view.submissions.length === 0 ? (
        <EmptyState title={t('fr.me.mineEmpty')} action={<ButtonLink href="/frontrow/misiuni">{t('fr.nav.missions')}</ButtonLink>} />
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {view.submissions.map(({ submission: s, mission, artist, points }) => (
            <Sheet key={s.id} label={mission?.title ?? s.id} className="fr-post" button={<>
  <Image unoptimized width={400} height={400} decoding="async" loading="lazy" src={picture(portrait(artist?.name), 400)} alt="" /><b>+{points}</b><span>▷ {n(s.views ?? 0)}</span>
</>}>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={s.status} t={t} />
                {artist && <Badge>{artist.name}</Badge>}
              </div>
              <p className="ds-title">{mission ? trFrontrow(lang, mission.title) : ''}</p>
              <ProofLink s={s} t={t} />
              {s.status === 'respinsa' && s.rejectReason && <Notice tone="scarlet">{t('fr.sub.reason', { reason: trFrontrow(lang, s.rejectReason) })}</Notice>}
              {s.status === 'aprobata' && (
                <p className="ds-subtitle ds-num flex flex-wrap items-center gap-2">
                  <span>
                    {t('fr.me.views')}: {s.views === null ? '-' : n(s.views)}
                  </span>
                  <ModelTag t={t} />
                  <span>· {t('fr.me.earned', { n: n(points) })}</span>
                </p>
              )}
              <p className="ds-body">{formatDate(lang, s.createdAt)}</p>
            </Sheet>
          ))}
        </div>
      )}
      {view.submissions.some((r) => r.submission.status === 'aprobata') && <p className="ds-body mt-2">{t('fr.me.viewsNote')}</p>}

      </>} rewards={<>
      {view.requests.length === 0 ? (
        <EmptyState title={t('fr.me.requestsEmpty')} action={<ButtonLink href="/frontrow/shop">{t('fr.me.toShop')}</ButtonLink>} />
      ) : (
        <div className="grid gap-3" data-testid="requests">
          {view.requests.map(({ request: q, reward, demoAccreditation }) => (
            <Card key={q.id} className="grid gap-2 p-5" data-testid={`request-${q.id}`}>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={q.status === 'aprobata' ? 'ok' : q.status === 'refuzata' ? 'scarlet' : 'warn'}>{q.auto ? t('fr.req.auto') : t(`fr.req.status.${q.status}` as Key)}</Badge>
                <span className="ds-subtitle ds-num">
                  {q.status === 'in_asteptare' ? t('fr.req.held', { n: q.cost }) : q.status === 'aprobata' ? t('fr.req.spent', { n: q.cost }) : t('fr.req.returned', { n: q.cost })}
                </span>
              </div>
              <p className="ds-title">{reward ? trFrontrow(lang, reward.name) : ''}</p>
              {q.status === 'refuzata' && q.reason && <Notice tone="scarlet">{t('fr.req.reason', { reason: q.reason })}</Notice>}
              {demoAccreditation && (badges.has(q.id) ? <AccreditationCard shown={badges.get(q.id)!} t={t} lang={lang} /> : <Notice tone="warn" data-testid="demo-accreditation-none">{t('fr.req.accredNone')}</Notice>)}
              <p className="ds-body">{formatDate(lang, q.createdAt)}</p>
            </Card>
          ))}
        </div>
      )}

      </>} />
      <div className="fr-invite" data-testid="referral">
        <div><strong>{ro ? 'Invită prieteni' : 'Invite friends'}</strong><p>{ro ? '+200 pct pentru fiecare prieten' : '+200 pts per friend'}</p></div>
        <CopyRef link={link} />
      </div>
      <p className="ds-body mt-2">{ro ? 'Punctele se acordă la prima postare aprobată a prietenului.' : 'Points are awarded on the first approved post.'}</p>
      <p className="mt-6 text-xs text-ink-3">Foto artiști prin Wikimedia Commons: Global Records (CC BY-SA 4.0), Alex Daragiu, Virgin Radio Romania, Notimex TV (CC BY 3.0), Alexandra Sachelarie (CC BY-SA 4.0), Nuță Lucian (CC BY-SA 2.0). Alte fotografii: Unsplash.</p>
    </Page>
  )
}

async function Content() {
  const { lang } = await getT()
  return (
    <LangProvider lang={lang}>
      <Panel />
    </LangProvider>
  )
}

export default function MePage() {
  return (
    <Suspense fallback={null}>
      <Content />
    </Suspense>
  )
}
