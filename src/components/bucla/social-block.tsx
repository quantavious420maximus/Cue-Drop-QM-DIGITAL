import Link from 'next/link'
import { ActionForm, RejectForm } from '../studio/action-form'
import { EmptyState } from '../ds/empty-state'
import { StatRow } from '../ds/page'
import { Badge } from '../ui/badge'
import { Card } from '../ui/card'
import type { SocialBlock } from '../../domain/bucla/social'
import type { TFn } from '../../lib/i18n'
import { formatNumber, type Lang } from '../../lib/i18n/lang'

type Action = (data: FormData) => Promise<{ error: string } | { done: string }>

const when = (iso: string): string => iso.slice(0, 16).replace('T', ' ')

/**
 * The block of the home of the department „Social și creatori”: the Loop of its clips. The approval here is not a second implementation: `decide` is the
 * very server action of the Studio queue, so the same rule, the same recorded decision and the same message to the creator apply.
 */
export function SocialLoop({ block, t, lang, mayApprove, decide }: { block: SocialBlock; t: TFn; lang: Lang; mayApprove: boolean; decide: Action }) {
  return (
    <Card className="grid content-start gap-4" id="bucla" data-testid="social-bucla">
      <div>
        <h2 className="ds-section-title">{t('bu.dep.title')}</h2>
        <p className="ds-subtitle">{t('bu.dep.sub')}</p>
      </div>
      <StatRow
        stats={[
          { label: t('bu.dep.approved'), value: formatNumber(lang, block.approved), detail: t('bu.dep.approved.d') },
          { label: t('bu.dep.pending'), value: formatNumber(lang, block.pending.length) },
          { label: t('bu.dep.campaigns'), value: formatNumber(lang, block.campaigns.length) },
          { label: t('bu.dep.opens'), value: formatNumber(lang, block.loop.opens), detail: t('bu.tag.urmarit') },
          { label: t('bu.dep.orders'), value: formatNumber(lang, block.loop.orders), detail: `${t('bu.dep.orders.d', { carts: block.loop.carts })}` },
        ]}
      />
      <section className="grid gap-2" aria-label={t('bu.dep.pending.title')} data-testid="social-pending">
        <h3 className="ds-title">{t('bu.dep.pending.title')}</h3>
        {block.pending.length === 0 ? (
          <EmptyState title={t('bu.dep.pending.empty')} />
        ) : (
          <ul className="grid gap-3">
            {block.pending.map((c) => (
              <li key={c.id} className="grid gap-2 border-t border-edge pt-3 first:border-t-0 first:pt-0" data-clip={c.id}>
                <p className="ds-title">
                  {c.artist} · {c.track} {c.montage && <Badge tone="accent">{t('bu.dep.montage')}</Badge>}
                </p>
                <p className="ds-subtitle">
                  {t('bu.dep.by', { by: c.requested_by })} · {when(c.requested_at)}
                </p>
                {mayApprove ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <ActionForm action={decide} submit={t('bu.dep.approve')}>
                      <input type="hidden" name="id" value={c.id} />
                      <input type="hidden" name="approve" value="da" />
                    </ActionForm>
                    <RejectForm action={decide} submit={t('bu.dep.reject')} title={t('bu.dep.rejectTitle')} reasonLabel={t('bu.dep.reasonLabel')}>
                      <input type="hidden" name="id" value={c.id} />
                      <input type="hidden" name="approve" value="nu" />
                    </RejectForm>
                  </div>
                ) : (
                  <p className="ds-subtitle">{t('bu.dep.readonly')}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="grid gap-2" aria-label={t('bu.dep.campaigns.title')} data-testid="social-campaigns">
        <h3 className="ds-title">{t('bu.dep.campaigns.title')}</h3>
        {block.campaigns.length === 0 ? (
          <p className="ds-body">{t('bu.dep.campaigns.empty')}</p>
        ) : (
          <ul className="grid gap-1">
            {block.campaigns.map((c) => (
              <li key={c.id} className="ds-body">
                <Link className="ds-link" href={`/campanii/${encodeURIComponent(c.id)}`}>{c.title}</Link> · {t('bu.dep.campaigns.line', { participants: formatNumber(lang, c.participants), clips: formatNumber(lang, c.clips) })}
              </li>
            ))}
          </ul>
        )}
      </section>
      {block.perks_waiting > 0 && <p className="ds-body" data-testid="social-perks">{t('bu.dep.perks', { n: block.perks_waiting })}</p>}
      <p className="ds-body">
        <Link className="ds-link" href="/consola/bucla" data-testid="social-open-bucla">{t('bu.dep.open')}</Link>
        {' · '}
        <Link className="ds-link" href="/consola/studio">{t('bu.dep.studio')}</Link>
      </p>
    </Card>
  )
}
