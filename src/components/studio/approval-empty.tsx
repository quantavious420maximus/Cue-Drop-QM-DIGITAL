import type { TFn } from '../../lib/i18n'
import Link from 'next/link'

/**
 * What the approval queue says while no clip waits for a person: nothing is waiting, and the way a clip gets here (make one in the montage and send it).
 * Nothing is made up to fill the space; the clip is made by a person.
 */
export function ApprovalEmpty({ t, makeHref }: { t: TFn; makeHref: string }) {
  return (
    <div className="mt-2 grid gap-3" data-testid="approval-empty">
      <p className="ds-subtitle">{t('st.q.none')} {t('st.q.emptyText')}</p>
      <p><Link className="ds-link text-sm" data-inline="" href={makeHref}>{t('st.q.emptyMake')}</Link></p>
    </div>
  )
}
