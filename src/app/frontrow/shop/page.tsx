import Image from 'next/image'
import { frontrowView } from '../../../lib/frontrow/render'
import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Badge } from '../../../components/ds/badge'
import { ButtonLink } from '../../../components/ds/button'
import { Sheet } from '../../../components/frontrow/sheet'
import { Heading } from '../../../components/frontrow/screen'
import { picture, productPhoto } from '../../../domain/frontrow/catalog'
import { Page } from '../../../components/ds/page'
import { TakeReward } from '../../../components/frontrow/reward-forms'
import { fanHoldsTicket } from '../../../domain/frontrow/holder'
import { Explore } from '../../../components/frontrow/explore'
import { discount } from '../../../domain/frontrow/rewards'
import { levelOf } from '../../../domain/frontrow/levels'
import { lifetimeOf } from '../../../domain/frontrow/journal'
import { availableOf, shopRows } from '../../../domain/frontrow/rewards'
import { LangProvider } from '../../../lib/i18n/client'
import type { Key } from '../../../lib/i18n'
import { trFrontrow } from '../../../lib/i18n/glossary-frontrow'
import { formatNumber } from '../../../lib/i18n/lang'
import { getT } from '../../../lib/i18n/server'
import { pageTitle } from '../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Shop Frontrow')
}

/** The rewards: cost, stock, minimum level. Merch is taken at once; the rest are requests an organiser decides. */
async function Content() {
  await connection()
  const { t, lang } = await getT()
  const { store, state, member } = await frontrowView()
  const me = member?.fanId ?? null
  const holder = !!me && fanHoldsTicket(state, store, me)
  const rows = shopRows(state, me, { ticketHolder: holder })
  const ro = lang === 'ro'
  const level = levelOf(me ? lifetimeOf(state.journal, me) : 0)
  const n = (x: number) => formatNumber(lang, x)
  return (
    <LangProvider lang={lang}>
      <Page width="narrow" className="fr-shop">
        <Heading title="Shop" state={state} me={me} ro={ro} />
        {me ? <div className="flex items-center justify-between">
          <strong className="fr-title" style={{ fontSize:40 }}>{n(availableOf(state,me))} <em className="fr-price">{ro ? 'PCT' : 'PTS'}</em></strong>
          <div className="text-right"><strong className="fr-title fr-price" style={{fontSize:28}}>{discount(level) > 0 && '−'}{discount(level)}%</strong>
            <div className="text-xs uppercase">{ro ? 'Reducere' : 'Discount'} {level}</div></div>
        </div> : <ButtonLink href="/frontrow">{t('fr.land.enter')}</ButtonLink>}
        <Explore tabs={[[ '', ro ? 'Toate' : 'All'], ['experience', ro ? 'Experiențe' : 'Experiences'], ['bilet', ro ? 'Bilete' : 'Tickets'], ['merch', 'Merch']]}
          artists={state.artists.filter(a => rows.some(r => r.reward.name.includes(a.name))).map(a => [a.id,a.name])}
          mine={state.fans.find(f => f.id === me)?.following ?? []}
          group={t('fr.me.points')} tags={me ? [['available', ro ? 'Îmi permit acum' : 'Affordable now']] : []}
          empty={<p className="ds-subtitle">{ro ? 'Nicio recompensă disponibilă' : 'No available rewards'}</p>}
          rows={rows.sort((a,b) => Number(!!productPhoto(b.reward.id)) - Number(!!productPhoto(a.reward.id))).map(({ reward, left, blocker }) => ({
            id: reward.id, artist: state.artists.find(a => reward.name.includes(a.name))?.id, tab: ['meet', 'backstage'].includes(reward.kind) ? 'experience' : reward.kind,
            tag: !blocker && !state.requests.some(q => q.fanId === me && q.rewardId === reward.id && q.status === 'aprobata') ? 'available' : '',
            content: <Sheet label={trFrontrow(lang, reward.name)} className="fr-product" button={<>
              <div className="fr-image">
                <Image unoptimized width={400} height={400} decoding="async" loading="lazy" alt="" src={picture(productPhoto(reward.id) ?? ({merch:'tshirt',meet:'meet',backstage:'backstage',bilet:'festival'})[reward.kind], 400)} />
                {state.requests.some(q => q.fanId === me && q.rewardId === reward.id && q.status === 'aprobata') ?
                  <span>{ro ? 'Cumpărat' : 'Owned'}</span> : blocker === 'level_too_low' ? <span className="fr-locked">{reward.minLevel}</span> :
                  left <= 3 && <span className="fr-low">{left ? t('fr.shop.left',{n:left}) : t('fr.shop.out')}</span>}
              </div>
              <strong>{trFrontrow(lang, reward.name)}</strong>
              <span className="fr-price" data-testid="reward-cost">{n(reward.cost)} {ro ? 'pct' : 'pts'}
                {discount(level) > 0 && <del>{n(state.rewards.find(w => w.id === reward.id)!.cost)}</del>}</span>
            </>}>
              <div className="grid gap-3" data-testid={`reward-${reward.id}`}>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="brand">{t(`fr.shop.kind.${reward.kind}` as Key)}</Badge>
                <Badge tone={reward.mode === 'auto' ? 'ok' : 'neutral'}>{t(`fr.shop.mode.${reward.mode}` as Key)}</Badge>
                {reward.demo && <Badge>{t('fr.demo.tag')}</Badge>}
                {reward.ticketOnly && <Badge tone="warn" data-testid="ticket-only-tag">{t('fr.shop.ticketOnly')}</Badge>}
              </div>
              <p className="ds-title">{trFrontrow(lang, reward.name)}</p>
              <p className="ds-subtitle">{trFrontrow(lang, reward.description)}</p>
              <p className="ds-body ds-num flex flex-wrap gap-x-2">
                <span data-testid="reward-cost">{t('fr.shop.cost', { n: reward.cost })}</span>
                <span>·</span>
                <span className={left <= 2 ? 'fr-urgent' : ''} data-testid="reward-left" >{left > 0 ? t('fr.shop.left', { n: left }) : t('fr.shop.out')}</span>
                {reward.minLevel && (
                  <>
                    <span>·</span>
                    <span>{t('fr.shop.minLevel', { level: t(`fr.me.level.${reward.minLevel}` as Key) })}</span>
                  </>
                )}
              </p>
              {me && (
                <>
                  {blocker && <p className="ds-subtitle font-semibold" data-testid="blocked">{t(`fr.shop.blocked.${blocker}` as Key)}</p>}
                  {blocker === 'ticket_required' && (
                    <p className="ds-body">
                      <Link href="/frontrow/eu#contul" className="ds-link">{t('fr.shop.howTo')}</Link>
                    </p>
                  )}
                  <TakeReward rewardId={reward.id} auto={reward.mode === 'auto'} disabled={blocker !== null} />
                </>
              )}
              {!me && <ButtonLink href="/frontrow">{t('fr.land.enter')}</ButtonLink>}
              <p className="ds-body">{t('fr.shop.demoNote')}</p>
              </div>
            </Sheet>
          }))} />
      </Page>
    </LangProvider>
  )
}

export default function ShopPage() {
  return (
    <Suspense fallback={null}>
      <Content />
    </Suspense>
  )
}
