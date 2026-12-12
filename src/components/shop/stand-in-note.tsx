'use client'

import { useT } from '../../lib/i18n/client'

/**
 * The calm note at the top of every demo shop page (the shop, the cart, the simulated payment, the order): this screen stands in for the
 * organiser's ticketing platform, which in production keeps this step and which Scena only listens to. It says so in the page's language.
 */
export function StandInNote() {
  const { t } = useT()
  return (
    <div role="note" className="ds-standin-note" data-testid="shop-stand-in">
      <strong>{t('integ.shop.label')}</strong>
      <span>{t('integ.shop.note')}</span>
    </div>
  )
}
