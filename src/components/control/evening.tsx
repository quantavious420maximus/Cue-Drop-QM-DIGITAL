'use client'

import type { EveningView } from '../../domain/control/view'
import { useT } from '../../lib/i18n/client'
import { tr } from '../../lib/i18n/glossary-control'
import { Badge } from '../ds/badge'
import { IconButton } from '../ds/button'

/** While the prepared hard evening is on: the screen says, over the map, that what it shows is a simulation. */
export function EveningLabel() {
  const { t } = useT()
  return (
    <p className="map-chip evening-label pointer-events-auto rounded-ctl px-3 py-1.5 text-caption font-semibold" role="status" title={t('ctl.evening.title')} data-testid="evening-label">
      <span className="ds-dot" data-tone="warn" aria-hidden="true" /> {t('ctl.evening.label')}
    </p>
  )
}

/**
 * The report a person on the ground sent, opened from its exclamation mark (or from the pitch remote, through the address): what was reported, where, by which
 * post and when, never anything about the person it is about. Once the team sent there has dealt with it, the same card carries the short closing report.
 * It stands on the left of the map, under the label of the simulation (over the drawer of a place, when one is open), clear of QM's window on the right.
 */
export function IncidentDetail({ evening, at, onClose }: { evening: EveningView; at: string; onClose(): void }) {
  const { t, lang } = useT()
  const { incident, closed } = evening
  if (!incident && !closed) return null
  const minutes = incident ? Math.max(0, Math.round((Date.parse(at) - Date.parse(incident.at)) / 60_000)) : 0
  const who = incident?.by ? `${tr(lang, incident.by.title)}, ${incident.by.holder}` : ''
  return (
    <section className="map-chip map-incident pointer-events-auto absolute left-3 z-20 grid w-[min(26rem,calc(100%-1.5rem))] gap-2 rounded-ctl px-4 py-3" aria-label={t('ctl.incident.title')} data-testid="incident-detail" data-state={closed ? 'closed' : 'open'}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-caption font-semibold text-ink-2">
            {t('ctl.incident.title')}
            <Badge tone="warn" pill>{t('ctl.incident.sim')}</Badge>
            {closed && <Badge tone="ok" pill>{t('ctl.incident.closed')}</Badge>}
          </p>
          <h2 className="ds-title text-headline">{t('ctl.incident.at', { place: incident?.place ?? closed?.place ?? '' })}</h2>
        </div>
        <IconButton label={t('ctl.incident.close')} onClick={onClose} data-testid="incident-close">
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
        </IconButton>
      </div>
      {closed ? (
        <p className="text-body" data-testid="incident-report">{tr(lang, closed.report)}</p>
      ) : incident ? (
        <>
          {/* the note is data: shown as text, in the words it was written in (the prepared one has its English in the glossary) */}
          <p className="text-body" data-testid="incident-note">{tr(lang, incident.note)}</p>
          <p className="ds-subtitle">{who ? (minutes === 0 ? t('ctl.incident.byNow', { who }) : t('ctl.incident.by', { who, n: minutes })) : ''} {t('ctl.incident.source')}</p>
          <p className="ds-subtitle">{t('ctl.incident.hint')}</p>
        </>
      ) : null}
    </section>
  )
}
