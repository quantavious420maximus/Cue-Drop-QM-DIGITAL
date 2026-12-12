'use client'

import { useActionState } from 'react'
import { Button } from '../../../components/ui/button'
import { Badge } from '../../../components/ui/badge'
import { useT } from '../../../lib/i18n/client'
import type { FinResult } from '../../../components/financiar/action-form'

/** The domain stops counting at this many minutes (`stockView`): the shelf lasts at least this long, so the cell says „over 16 h”, not a number that reads as exact. */
const MINUTES_CAP = 999

interface Row {
  sku: string
  name: string
  unit: string
  qty: number
  capacity: number
  threshold: number
  low: boolean
  per_hour: number
  minutes_left: number | null
}

/** The products of a place with what is on the shelf, and a quantity to ask for next to each: only the lines with a number go in the request. */
export function RestockForm({ action, place, rows }: { action: (prev: FinResult | null, data: FormData) => Promise<FinResult>; place: string; rows: Row[] }) {
  const [state, run, pending] = useActionState<FinResult | null, FormData>(action, null)
  const { t, lang } = useT()
  return (
    <form action={run} className="grid grid-cols-[minmax(0,1fr)] gap-2">
      <input type="hidden" name="place" value={place} />
      <ul className="orbit-stock">
        {rows.map(r => (
          <li key={r.sku} data-low={r.low}>
            <div className="orbit-meta">
              <h3>{r.name}</h3>
              {r.low && <Badge tone="warn">{lang === 'ro' ? 'Sub prag' : 'Low stock'}</Badge>}
            </div>
            <div>
              <span className="sr-only">{t('fin.stoc.f.shelf')}</span>
              <strong>{r.qty}</strong> / {r.capacity} {r.unit}
              <meter aria-label={r.name} min={0} max={Math.max(1, r.capacity)} value={r.qty} data-low={r.low} />
            </div>
            <dl>
              <div><dt>{t('fin.stoc.f.threshold')}</dt><dd>{r.threshold}</dd></div>
              <div><dt>{t('fin.stoc.f.perHour')}</dt><dd>{r.per_hour}</dd></div>
              <div><dt>{t('fin.stoc.f.lasts')}</dt><dd>{r.minutes_left === null ? '-' : r.minutes_left >= MINUTES_CAP ? t('fin.stoc.f.over') : r.minutes_left + ' min'}</dd></div>
            </dl>
            <label>
              <span>{t('fin.stoc.f.ask')}</span>
              <input type="number" inputMode="numeric" name={`qty:${r.sku}`} min={0} max={r.capacity} step={1} placeholder="0" defaultValue={r.low ? Math.max(0, r.capacity - r.qty) : ''} aria-label={t('fin.stoc.f.qty', { name: r.name })} className="ds-field !w-16 text-right tabular-nums sm:!w-24" />
              <span className="text-xs text-ink-3">{r.unit}</span>
            </label>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>{t('fin.stoc.f.submit')}</Button>
        <span className="text-xs text-ink-3">{t('fin.stoc.f.note')}</span>
        {state && <span role="status" className={`text-sm ${'error' in state ? 'text-scarlet-ink' : 'text-ok-ink'}`}>{'error' in state ? state.error : state.message}</span>}
      </div>
    </form>
  )
}
