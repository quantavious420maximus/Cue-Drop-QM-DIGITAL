import { ButtonLink } from '../ds/button'
import { Card } from '../ds/card'
import { Badge } from '../ds/badge'
import { buyerEmailOf, memberFanId } from '../../domain/frontrow/binding'
import { accreditationsOfFan } from '../../domain/frontrow/accreditation'
import { balanceOf, lifetimeOf } from '../../domain/frontrow/journal'
import { fanHoldsTicket } from '../../domain/frontrow/holder'
import { levelOf } from '../../domain/frontrow/levels'
import { readState } from '../../domain/frontrow/store'
import { linkDeclined, rememberedFan } from '../../lib/frontrow/session'
import { getT } from '../../lib/i18n/server'
import { currentRoleClaim } from '../../lib/session'
import { readStore } from '../../twin/request'
import type { Key } from '../../lib/i18n'

/**
 * Frontrow on the client's own pages. A buyer whose account has a profile sees the points, the level and the way to the missions (and to the accreditation, when a reward made one);
 * a buyer without one sees how to start with the account; anyone else sees the plain start card. On the ticket page (`onTicket`) nothing is drawn for a session that is not a buyer.
 */
export async function ClientFrontrowCard({ onTicket = false }: { onTicket?: boolean }) {
  const { t } = await getT()
  const claim = await currentRoleClaim()
  const email = buyerEmailOf(claim)
  const store = await readStore()
  const state = readState(store)
  const fanId = memberFanId(state, claim)
  if (onTicket && !email) return null
  const fan = fanId ? state.fans.find((f) => f.id === fanId) : undefined
  if (fan) {
    const level = levelOf(lifetimeOf(state.journal, fan.id))
    const badges = accreditationsOfFan(store, fan.id).size
    return (
      <Card aria-labelledby="frontrow" data-testid="client-frontrow" className="grid gap-3 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="frontrow" className="ds-section-title">{t('fr.client.card.title')}</h2>
          {email && <Badge tone={fanHoldsTicket(state, store, fan.id) ? 'brand' : 'neutral'}>{t(fanHoldsTicket(state, store, fan.id) ? 'fr.acct.hasTicket' : 'fr.acct.noTicket')}</Badge>}
        </div>
        <p className="ds-title ds-num" data-testid="client-frontrow-points">{t('fr.client.card.points', { n: balanceOf(state.journal, fan.id), level: t(`fr.me.level.${level}` as Key) })}</p>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href="/frontrow/misiuni" variant="secondary">{t('fr.client.card.missions')}</ButtonLink>
          <ButtonLink href="/frontrow/eu" variant="secondary">{t('fr.client.card.panel')}</ButtonLink>
          {badges > 0 && (
            <ButtonLink href="/frontrow/eu#cereri" variant="secondary" data-testid="client-frontrow-accred">{t('fr.client.card.accred')}</ButtonLink>
          )}
        </div>
      </Card>
    )
  }
  if (email) {
    const old = (await linkDeclined()) ? null : await rememberedFan(state)
    return (
      <Card aria-labelledby="frontrow" data-testid="client-frontrow" className="grid gap-3 p-5">
        <h2 id="frontrow" className="ds-section-title">{t('fr.client.title')}</h2>
        <p className="ds-subtitle">{t('fr.client.card.startBody')}</p>
        {old && <p className="ds-body" data-testid="client-frontrow-offer">{t('fr.client.card.offer')}</p>}
        <div>
          <ButtonLink href="/frontrow" variant="secondary">{old ? t('fr.client.card.offerGo') : t('fr.client.open')}</ButtonLink>
        </div>
      </Card>
    )
  }
  return (
    <Card aria-labelledby="frontrow" data-testid="client-frontrow" className="grid gap-3 p-5">
      <h2 id="frontrow" className="ds-section-title">{t('fr.client.title')}</h2>
      <p className="ds-subtitle">{t('fr.client.body')}</p>
      <div>
        <ButtonLink href="/frontrow" variant="secondary">{t('fr.client.open')}</ButtonLink>
      </div>
    </Card>
  )
}
