'use client'

import { useActionState } from 'react'
import { Badge } from '../../../components/ds/badge'
import { Button } from '../../../components/ui/button'
import type { MessageArtist } from '../../../domain/mesaj-artist/artists'
import { useT } from '../../../lib/i18n/client'
import { buyDemoAction, type BuyState } from './actions'

/**
 * The purchase, with the one question it asks: „Artistul tău preferat”. The choice is required (the browser asks for it, and the server checks it
 * again). Only the demo artist can be chosen; any other name is listed closed, with the reason, until that artist gives consent.
 */
export function BuyForm({ artists }: { artists: readonly MessageArtist[] }) {
  const { t } = useT()
  const [state, action, pending] = useActionState<BuyState, FormData>(buyDemoAction, null)
  return (
    <form action={action} className="grid gap-4">
      <fieldset className="grid gap-2" data-testid="buy-artist">
        <legend className="ds-title">{t('ma.buy.legend')}</legend>
        <p className="ds-body">{t('ma.buy.hint')}</p>
        <div className="ds-choices">
          {artists.map((a) =>
            a.status === 'demo' ? (
              <label key={a.slug} className="ds-choice" data-testid={`buy-artist-${a.slug}`}>
                <input type="radio" name="artist" value={a.slug} required className="size-5 shrink-0" />
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{a.name}</span>
                  <Badge tone="brand">{t('ma.demoArtist')}</Badge>
                </span>
              </label>
            ) : (
              <label key={a.slug} className="ds-choice" data-off="" data-testid={`buy-artist-${a.slug}`}>
                <input type="radio" name="artist" value={a.slug} disabled className="size-5 shrink-0" />
                <span className="flex flex-wrap items-center gap-2">
                  <span>{a.name}</span>
                  <Badge>{t('ma.awaitingConsent')}</Badge>
                </span>
              </label>
            ),
          )}
        </div>
      </fieldset>
      <Button type="submit" size="lg" disabled={pending} className="w-full">{pending ? t('dc.buying') : t('dc.buy')}</Button>
      {state?.error && <p role="alert" className="ds-subtitle !text-scarlet-ink">{state.error}</p>}
    </form>
  )
}
