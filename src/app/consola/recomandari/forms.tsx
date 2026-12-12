'use client'

import { useActionState } from 'react'
import { Badge } from '../../../components/ui/badge'
import { Button } from '../../../components/ui/button'
import { field } from '../../../components/ui/field'
import { ActionRow, ActionRows, MoreOptions } from '../../../components/ds/calm'
import type { Priority } from '../../../domain/recomandari/types'
import { useT } from '../../../lib/i18n/client'
import type { Key } from '../../../lib/i18n'
import { savePrioritiesAction, type FormState } from './actions'

export function PrioritiesForm({ priorities, blocked = [] }: { priorities: Priority[]; /** The gaps a contradictory rule keeps from being offered: marked on their own row. */ blocked?: string[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(savePrioritiesAction, null)
  const { t } = useT()
  return (
    <form action={action} className="grid gap-4">
      {/* what is required stays open: which gaps we chase this week. The weight and the note of each wait under one line. */}
      <ActionRows>
        {priorities.map((p) => (
          <ActionRow
            key={p.gap}
            title={
              <label className="flex min-h-11 items-center gap-2.5">
                <input type="checkbox" name={`active_${p.gap}`} defaultChecked={p.active} className="size-5 flex-none accent-[var(--ds-brand-strong)]" />
                <span className="min-w-0">{t(`fin.rec.gap.${p.gap}` as Key)}</span>
                {blocked.includes(p.gap) && <Badge tone="warn">{t('fin.rec.blockedTag')}</Badge>}
              </label>
            }
          />
        ))}
      </ActionRows>
      <MoreOptions label={t('calm.more')}>
        {priorities.map((p) => (
          <fieldset key={p.gap} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 sm:grid-cols-[12rem_auto_minmax(0,1fr)]">
            <legend className="sr-only">{t(`fin.rec.gap.${p.gap}` as Key)}</legend>
            <span className="ds-title">{t(`fin.rec.gap.${p.gap}` as Key)}</span>
            <label className="flex items-center gap-2 ds-subtitle">
              <span>{t('fin.rec.f.weight')}</span>
              <input name={`weight_${p.gap}`} type="number" inputMode="numeric" min={0} max={100} step={1} defaultValue={p.weight} className={`${field} !w-20 text-right tabular-nums`} />
            </label>
            <input name={`note_${p.gap}`} defaultValue={p.note} maxLength={200} aria-label={`${t('fin.rec.f.note')}: ${t(`fin.rec.gap.${p.gap}` as Key)}`} className={`${field} max-sm:col-span-2`} placeholder={t('fin.rec.f.note.ph')} />
          </fieldset>
        ))}
        <p className="text-xs text-ink-3">{t('fin.rec.f.help')}</p>
      </MoreOptions>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>{pending ? t('fin.rec.f.saving') : t('fin.rec.f.save')}</Button>
        {state && (
          <p role="status" className={`text-sm ${state.tone === 'ok' ? 'text-ok-ink' : 'text-scarlet-ink'}`}>{state.message}</p>
        )}
      </div>
    </form>
  )
}
