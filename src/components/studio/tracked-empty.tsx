import Link from 'next/link'
import type { TFn } from '../../lib/i18n'

/** True when no clip has a tracked link yet: a link exists only for a clip a person has approved. */
export const noTrackedLinks = (clips: readonly { link: unknown }[]): boolean => clips.every((c) => !c.link)

/**
 * What the list of clips says while no clip is approved: so far there is no tracked link, and the two steps that lead to one (make a clip in the
 * montage, then approve it). Nothing here is made up to fill the space. `approveHref` is where the approval queue is on this page, when this
 * session may approve; without it the second step is only named.
 */
export function TrackedEmpty({ t, makeHref, approveHref }: { t: TFn; makeHref: string; approveHref: string | null }) {
  return (
    <div className="mt-2 grid gap-3" data-testid="tracked-empty">
      <p className="ds-subtitle">{t('st.tr.title')}. {t('st.tr.text')}</p>
      <ol className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <li><Link className="ds-link" data-inline="" href={makeHref}>{t('st.tr.make')}</Link></li>
        <li>{approveHref ? <Link className="ds-link" data-inline="" href={approveHref}>{t('st.tr.approve')}</Link> : <span className="text-ink-3">{t('st.tr.approve')}</span>}</li>
      </ol>
    </div>
  )
}
