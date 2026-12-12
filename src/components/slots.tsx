import Link from 'next/link'
import { getCampaign, listCampaigns } from '../domain/clipuri/campaign'
import { formatInt, participantPage } from '../domain/clipuri/leaderboard'
import { offersForAsync } from '../domain/recomandari/offers'
import { pickOfferWriter } from '../domain/recomandari/writer'
import { getFan } from '../domain/spine/fans'
import type { Store } from '../domain/store'
import type { TFn } from '../lib/i18n'
import type { Lang } from '../lib/i18n/lang'
import { readStore } from '../twin/request'
import { OfferCards } from './recomandari/offer-cards'
import { Badge } from './ui/badge'
import { ButtonLink } from './ui/button'
import { Card } from './ui/card'

/**
 * Extension slots on „Biletul meu”.
 * SlotRecomandari: „Îți lipsește”, up to three offers for what the fan's plan is missing, each with its written reason.
 * SlotCampanie: the ticket owner's views, place, personal code and tickets brought in the live campaign,
 * or an invitation to join when the owner is not a participant.
 */
export async function SlotRecomandari({ email, lang = 'ro' }: { email: string; lang?: Lang }) {
  const store = await readStore()
  const fan = getFan(store, email)
  if (!fan) return null
  // Claude rephrases the reason in Romanian only; for a reader of English the template reason goes through the glossary instead, so no Romanian sentence reaches the card
  const writer = lang === 'en' ? undefined : pickOfferWriter()
  const offers = await offersForAsync(store, fan.id, new Date(), { writer })
  return (
    <OfferCards
      offers={offers.map((o) => ({
        id: o.id,
        title: o.title,
        reason: o.reason,
        quantity: o.quantity,
        unit_price: o.unit_price,
        example: o.benefit_id !== null && store.benefits.get(o.benefit_id)?.example === true,
      }))}
    />
  )
}

export function SlotCampanie({ email, store, t }: { email: string; store: Store; t: TFn }) {
  const live = listCampaigns(store).find((c) => c.status === 'live')
  const campaign = live ? getCampaign(store, live.id) : null
  if (!campaign) return null
  const base = `/campanii/${encodeURIComponent(campaign.id)}`
  const fan = getFan(store, email)
  const page = fan ? participantPage(store, campaign.id, fan.id) : null

  if (!page) {
    return (
      <Card aria-labelledby="campanie">
        <h2 id="campanie" className="ds-section-title">{t('tk.camp.title', { title: campaign.title })}</h2>
        <p className="ds-subtitle mt-2">{t('tk.camp.invite')}</p>
        <div className="mt-3">
          <ButtonLink href={`${base}/inscriere`} variant="ghost">{t('tk.camp.join')}</ButtonLink>
        </div>
      </Card>
    )
  }

  return (
    <Card aria-labelledby="campanie">
      <h2 id="campanie" className="ds-section-title">{t('tk.camp.title', { title: campaign.title })}</h2>
      <p className="ds-subtitle ds-num mt-2">
        {formatInt(page.total_views)} views · {page.rank !== null ? t('tk.camp.rank', { n: page.rank }) : t('tk.camp.noRank')}
      </p>
      <p className="ds-subtitle mt-1">
        {t('tk.camp.code')} <Badge tone="accent">{page.code}</Badge> · {t('tk.camp.brought', { n: page.tickets_brought })}
      </p>
      {page.simulated && <p className="mt-2"><Badge tone="warn">{t('tk.camp.simulated')}</Badge></p>}
      <p className="ds-subtitle mt-3">
        <Link className="ds-link" href={`${base}/participant/${encodeURIComponent(page.fan_id)}`}>{t('tk.camp.page')}</Link>
      </p>
    </Card>
  )
}
