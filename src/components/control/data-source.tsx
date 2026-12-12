'use client'

import { useEffect, useState } from 'react'
import type { ControlView } from '../../domain/control/view'
import { chipOf } from '../../domain/ingest/label'
import { setDataSource } from '../../lib/control-client'
import { Badge } from '../ds/badge'
import { Segmented } from '../ds/segmented'
import { useT } from '../../lib/i18n/client'
import { tr } from '../../lib/i18n/glossary-control'

/** Seconds that passed on this screen since the last answer arrived, counted every second so the chip does not wait for the next poll. */
function useElapsed(receivedAt: number | null): number {
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    const tick = () => setNow(Date.now())
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [])
  return now !== null && receivedAt !== null ? Math.max(0, (now - receivedAt) / 1000) : 0
}

/** The quiet chip of the top bar: where the numbers come from and, for live, how fresh they are. Scarlet when nothing has arrived for a while. */
export function DataChip({ data, receivedAt }: { data: ControlView['data']; receivedAt: number | null }) {
  const { lang } = useT()
  const chip = chipOf(data, useElapsed(receivedAt))
  return (
    <Badge tone={chip.tone} pill title={tr(lang, chip.title)} data-testid="data-chip" data-source={data.source} data-stale={chip.tone === 'scarlet' ? 'true' : 'false'}>
      {tr(lang, chip.text)}
    </Badge>
  )
}

/**
 * The technical state of the screen, said apart from the festival: when the last answer of the poll arrived, or that the connection dropped.
 * Quiet text, never a colour shared with an issue. The number moves every second; a screen reader hears only the change of connection.
 */
export function Freshness({ receivedAt, online }: { receivedAt: number | null; online: boolean }) {
  const { t } = useT()
  const s = Math.round(useElapsed(receivedAt))
  const text = !online ? t('ctl.offline') : receivedAt === null ? t('ctl.fresh.wait') : s < 120 ? t('ctl.fresh.s', { n: s }) : t('ctl.fresh.min', { n: Math.round(s / 60) })
  return (
    <span className="room-fresh" data-online={online} title={t('ctl.fresh.title')} data-testid="room-fresh">
      <span className="room-fresh-dot" aria-hidden="true" />
      <span className="room-fresh-text">{text}</span>
      <span className="sr-only" aria-live="polite">{online ? t('ctl.online') : t('ctl.offline')}</span>
    </span>
  )
}

/** One plain sentence under the top bar when live numbers cannot be taken as facts: nothing ever arrived, or nothing arrived for a while. */
export function DataNotice({ data, receivedAt }: { data: ControlView['data']; receivedAt: number | null }) {
  const { lang } = useT()
  const notice = chipOf(data, useElapsed(receivedAt)).notice
  if (!notice) return null
  return (
    <p role="status" className="mx-3 mt-3 rounded-ctl border border-edge bg-canvas px-3 py-2 text-footnote text-scarlet-ink" data-testid="data-notice">
      {tr(lang, notice)}
    </p>
  )
}

/** „Sursă date”: Simulare or Live. Only the owner and the organiser get it (the server refuses anybody else). */
export function SourcePicker({ source, onChanged }: { source: ControlView['data']['source']; onChanged(): void }) {
  const { t, lang } = useT()
  const [busy, setBusy] = useState(false)
  const value = source === 'simulator' ? 'simulator' : 'live'
  return (
    <span className="inline-flex shrink-0" title={value === 'simulator' ? tr(lang, chipOf({ source: 'simulator' } as ControlView['data']).title) : undefined} data-testid="source-picker" data-source={source}>
    <Segmented<'simulator' | 'live'>
      label={t('ctl.source.label')}
      className="shrink-0"
      disabled={busy}
      tone={value === 'simulator' ? 'warn' : undefined}
      value={value}
      options={[
        { id: 'simulator', label: t('ctl.source.sim'), props: { 'data-testid': 'source-simulator' } },
        { id: 'live', label: t('ctl.source.live'), props: { 'data-testid': 'source-live' } },
      ]}
      onChange={(next) => {
        if (next === value) return
        setBusy(true)
        void setDataSource(next).then(() => {
          setBusy(false)
          onChanged()
        })
      }}
    />
    </span>
  )
}
