'use client'

import { useActionState, useState, useTransition } from 'react'
import { Button as DsButton } from '../../../components/ds/button'
import { Button } from '../../../components/ui/button'
import { field } from '../../../components/ui/field'
import { MoreOptions } from '../../../components/ds/calm'
import { useT } from '../../../lib/i18n/client'
import { loadExampleAction, prepareAction, type PrepareState } from './actions'

const EMPTY = { organizer: '', event: '', store_code: '', regulament: '', bilete: '', produse: '' }

/** The three pasted texts. „Încarcă exemplul” fills them with the invented Festivalul Dealul Verde 2027. */
export function LaunchForm() {
  const { t } = useT()
  const [state, action, pending] = useActionState<PrepareState, FormData>(prepareAction, null)
  const [v, setV] = useState(EMPTY)
  const [loading, start] = useTransition()
  const set = (k: keyof typeof EMPTY) => (e: { target: { value: string } }) => setV((cur) => ({ ...cur, [k]: e.target.value }))

  return (
    <form action={action} className="grid gap-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="grid gap-1 text-sm">
          <span className="text-ink-3">{t('ln.f.organizer')}</span>
          <input name="organizer" required value={v.organizer} onChange={set('organizer')} className={field} />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-ink-3">{t('ln.f.event')}</span>
          <input name="event" required value={v.event} onChange={set('event')} className={field} />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-ink-3">{t('ln.f.code')}</span>
          <input name="store_code" required value={v.store_code} onChange={set('store_code')} className={field} placeholder={t('ln.f.code.hint')} autoCapitalize="none" />
        </label>
      </div>
      <label className="grid gap-1 text-sm">
        <span className="text-ink-3">{t('ln.f.rules')}</span>
        <textarea name="regulament" required rows={5} value={v.regulament} onChange={set('regulament')} className={field} placeholder={t('ln.f.rules.hint')} />
      </label>
      <label className="grid gap-1 text-sm">
        <span className="text-ink-3">{t('ln.f.tickets')}</span>
        <span id="ln-tickets-how" className="text-xs text-ink-3">{t('ln.f.tickets.how')}</span>
        <textarea name="bilete" aria-describedby="ln-tickets-how" required rows={3} value={v.bilete} onChange={set('bilete')} className={field} placeholder={t('ln.f.tickets.hint')} />
      </label>
      {/* the list of products may stay empty: it waits under one line (the example still fills it) */}
      <MoreOptions label={t('calm.more')}>
        <label className="grid gap-1 text-sm">
          <span className="text-ink-3">{t('ln.f.products')}</span>
          <span id="ln-products-how" className="text-xs text-ink-3">{t('ln.f.products.how')}</span>
          <textarea name="produse" aria-describedby="ln-products-how" rows={4} value={v.produse} onChange={set('produse')} className={field} placeholder={t('ln.f.products.hint')} />
        </label>
      </MoreOptions>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>{pending ? t('ln.f.busy') : t('ln.f.prepare')}</Button>
        {/* the helper of the demo stands beside the real button, as a quiet one: it only fills the fields */}
        <DsButton variant="quiet" disabled={loading} onClick={() => start(async () => setV(await loadExampleAction()))}>
          {t('ln.example')}
        </DsButton>
        {state && (
          <p role="status" className={`text-sm ${state.tone === 'ok' ? 'text-ok-ink' : 'text-scarlet-ink'}`}>
            {state.message}
          </p>
        )}
      </div>
      <p className="text-xs text-ink-3">{t('ln.example')}: {t('ln.example.note')}</p>
    </form>
  )
}
