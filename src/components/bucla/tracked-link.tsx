'use client'

import { useT } from '../../lib/i18n/client'
import type { ClipRow } from '../../domain/studio/views'

/** The tracked link of an approved clip and what came through it: the same line on every kind of clip card. */
export function TrackedLink({ link }: { link: NonNullable<ClipRow['link']> }) {
  const { t } = useT()
  return (
    <p className="text-xs text-ink-3" data-testid="clip-tracked">
      {t('bu.clip.link')}: <a className="underline" href={`/c/${link.code}`} data-testid="clip-tracked-link">{`/c/${link.code}`}</a> · {t('bu.clip.stats', { opens: link.opens, carts: link.carts, orders: link.orders })}
    </p>
  )
}
