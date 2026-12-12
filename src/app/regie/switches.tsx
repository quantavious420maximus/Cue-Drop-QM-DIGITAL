'use client'

import { useState, useTransition } from 'react'
import { Badge } from '../../components/ds/badge'
import { Button } from '../../components/ui/button'
import type { SwitchView } from '../../lib/ops-status'
import { useT } from '../../lib/i18n/client'
import { localeOf } from '../../lib/i18n/lang'
import type { Key } from '../../lib/i18n'
import { OPS_CHANGED } from '../../components/read-only-banner'
import { setSwitchAction } from './actions'

/**
 * The emergency switches of the stage, for the owner: each says what it does, whether it is on, and who flipped it and when. One press changes it for every
 * instance at once; the page then shows what the server now has.
 */
export function Switches({ initial }: { initial: SwitchView[] }) {
  const { t, lang } = useT()
  const [views, setViews] = useState<SwitchView[]>(initial)
  const [error, setError] = useState<string | null>(null)
  const [busy, start] = useTransition()

  const flip = (id: SwitchView['id'], on: boolean) =>
    start(async () => {
      setError(null)
      const r = await setSwitchAction(id, on)
      if (r && 'error' in r) return setError(r.error)
      if (r) window.dispatchEvent(new Event(OPS_CHANGED))
      if (r) setViews((cur) => cur.map((v) => (v.id === id ? { ...v, on: r.on, by: 'owner', at: new Date().toISOString() } : v)))
    })

  return (
    <div className="grid gap-3" data-testid="switches">
      {error && <p role="alert" className="text-sm text-scarlet-ink" data-testid="switch-error">{error}</p>}
      <ul className="ds-numlist">
        {views.map((v) => (
          <li key={v.id}>
            <div data-testid={`switch-${v.id}`} data-on={v.on ? 'true' : 'false'} className="ds-tile" data-tone={v.on ? 'warn' : undefined}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="ds-title flex flex-wrap items-center gap-2">
                  {t(`ops.sw.${v.id}.title` as Key)} <Badge tone={v.on ? 'warn' : 'neutral'} data-testid={`switch-${v.id}-state`}>{v.on ? t('ops.sw.on') : t('ops.sw.off')}</Badge>
                </p>
                <Button type="button" variant={v.on ? 'primary' : 'ghost'} disabled={busy} aria-pressed={v.on} onClick={() => flip(v.id, !v.on)} data-testid={`switch-${v.id}-toggle`}>
                  {v.on ? t('ops.sw.turnOff') : t('ops.sw.turnOn')}
                </Button>
              </div>
              <p className="ds-subtitle">{t(`ops.sw.${v.id}.what` as Key)}</p>
              <p className="ds-body" data-testid={`switch-${v.id}-by`}>
                {v.by && v.at ? t('ops.sw.by', { by: t('ops.sw.who.owner'), at: new Date(v.at).toLocaleString(localeOf(lang)) }) : t('ops.sw.never')}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
