'use client'

import { useActionState } from 'react'
import { formatRonIn } from '../../domain/suport/templates'
import { useT } from '../../lib/i18n/client'
import { tr } from '../../lib/i18n/glossary-pages'
import { Badge } from '../ui/badge'
import { Button } from '../ui/button'
import { Card } from '../ui/card'
import { acceptOfferAction, declineOfferAction, type OfferState } from './actions'

export interface OfferCardView {
  id: string
  title: string
  reason: string
  quantity: number
  unit_price: number | null
  /** The item is an example the organisers do not sell today (invented stock and price). */
  example: boolean
}

function Actions({ id, title }: { id: string; title: string }) {
  const { t } = useT()
  const [accepted, accept, acceptPending] = useActionState<OfferState, FormData>(acceptOfferAction.bind(null, id), null)
  const [declined, decline, declinePending] = useActionState<OfferState, FormData>(declineOfferAction.bind(null, id), null)
  const error = accepted?.error ?? declined?.error
  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-2">
        <form action={accept}>
          <Button type="submit" variant="ghost" disabled={acceptPending || declinePending} aria-label={t('tk.offers.addAria', { title })}>{t('tk.offers.add')}</Button>
        </form>
        <form action={decline}>
          <button type="submit" className="ds-btn" data-variant="quiet" data-size="md" disabled={acceptPending || declinePending}>{t('tk.offers.no')}</button>
        </form>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-scarlet-ink">{error}</p>}
    </div>
  )
}

/** „Îți lipsește”: up to three cards, each with the reason, the price for the group and the two answers. */
export function OfferCards({ offers }: { offers: OfferCardView[] }) {
  const { t, lang } = useT()
  const ron = (bani: number): string => formatRonIn(lang, bani)
  if (offers.length === 0) return null
  return (
    <section aria-labelledby="lipseste" className="grid gap-3">
      <h2 id="lipseste" className="ds-section-title">{t('tk.offers.title')}</h2>
      {offers.map((o) => (
        <Card key={o.id}>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="ds-title">{tr(lang, o.title)}</h3>
            {o.example && <Badge tone="warn">{t('tk.offers.example')}</Badge>}
          </div>
          <p className="ds-subtitle mt-2">{tr(lang, o.reason)}</p>
          {o.unit_price !== null && (
            <p className="ds-subtitle ds-num mt-2">
              {o.quantity > 1 ? t('tk.offers.group', { total: ron(o.unit_price * o.quantity), n: o.quantity, unit: ron(o.unit_price) }) : t('tk.offers.price', { price: ron(o.unit_price) })}
            </p>
          )}
          {o.example && <p className="ds-body mt-1">{t('tk.offers.invented')}</p>}
          <Actions id={o.id} title={tr(lang, o.title)} />
        </Card>
      ))}
    </section>
  )
}
