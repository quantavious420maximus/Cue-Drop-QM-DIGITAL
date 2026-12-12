import { ActionForm } from '../financiar/action-form'
import { Badge } from '../ds/badge'
import type { Advice } from '../../domain/bani/advice'
import { confirmAdviceAction } from '../../app/consola/venituri/actions'
import { translate } from '../../lib/i18n'
import { DEFAULT_LANG, type Lang } from '../../lib/i18n/lang'

const KIND = { muta_bar: 'pg.adv.kind.muta_bar', stoc: 'pg.adv.kind.stoc', oferta: 'pg.adv.kind.oferta' } as const

/** One recommendation: what to do, the figures it comes from, and the one button that confirms. Nothing happens before the button. */
export function AdviceCard({ advice, lang = DEFAULT_LANG }: { advice: Advice; lang?: Lang }) {
  return (
    <article className="ds-card money-card money-advice" data-done={advice.confirmed} data-testid="advice">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="brand">{translate(lang, KIND[advice.kind])}</Badge>
        <Badge tone={advice.source === 'simulator' ? 'warn' : 'live'}>{translate(lang, advice.source === 'simulator' ? 'pg.money.src.sim' : 'pg.money.src.live')}</Badge>
        {advice.confirmed && <Badge tone="ok">{translate(lang, 'pg.adv.confirmed')}</Badge>}
      </div>
      <p className="ds-title">{advice.title}</p>
      <dl className="money-figures">
        {advice.figures.map((f) => (
          <div key={f.label}>
            <dt>{f.label}</dt>
            <dd>{f.value}</dd>
          </div>
        ))}
      </dl>
      <p className="ds-body">{advice.action}</p>
      {!advice.confirmed && (
        <div className="no-print">
          <ActionForm action={confirmAdviceAction} fields={{ id: advice.id }} label={advice.confirm_label} variant="primary" />
          <p className="ds-subtitle mt-1">{advice.effect}</p>
        </div>
      )}
    </article>
  )
}
