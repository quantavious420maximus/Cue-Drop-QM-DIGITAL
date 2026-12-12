'use client'

import { useEffect, useState } from 'react'
import { clockLabel } from '../../lib/live-client'
import { fetchAnnouncements, markShown, type ParticipantAnnouncement } from '../../lib/teren-client'
import { Badge } from '../ds/badge'
import { useT } from '../../lib/i18n/client'
import { tr } from '../../lib/i18n/glossary-control'

const POLL_MS = 10_000
const SEEN = 'scena.anunturi.vazute'

/** Remembers in this browser which announcements it already counted, so the organiser's count is of sessions and not of polls. */
function firstTime(id: string): boolean {
  try {
    const seen = new Set<string>(JSON.parse(localStorage.getItem(SEEN) ?? '[]') as string[])
    if (seen.has(id)) return false
    seen.add(id)
    localStorage.setItem(SEEN, JSON.stringify([...seen].slice(-40)))
    return true
  } catch {
    return false
  }
}

/**
 * The announcements of the organisers on a participant's page: the most serious one aimed at this participant as a banner (in the colours of
 * the page, scarlet only when it is urgent), and the list of every valid one under „Anunțuri”. A zone announcement is a banner only for those
 * whose location is on and who are in that zone; everybody else finds it in the list. It reads on a slow beat and writes nothing but a count.
 */
export function AnnouncementBanner({ barcode = null }: { barcode?: string | null }) {
  const { t, lang } = useT()
  const [data, setData] = useState<{ banner: ParticipantAnnouncement[]; list: ParticipantAnnouncement[] } | null>(null)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    let alive = true
    let timer: ReturnType<typeof setTimeout> | undefined
    const run = async () => {
      if (!document.hidden) {
        const d = await fetchAnnouncements(barcode)
        if (alive && d) {
          setData(d)
          for (const a of d.banner) if (firstTime(a.id)) void markShown(a.id)
        }
      }
      if (alive) timer = setTimeout(run, POLL_MS)
    }
    void run()
    return () => {
      alive = false
      if (timer) clearTimeout(timer)
    }
  }, [barcode])
  if (!data || data.list.length === 0) return null
  const top = data.banner[0]
  return (
    <section aria-label={t('ctl.ann.list')} className="grid gap-2" data-testid="announcements">
      {top && (
        <div role={top.severity === 'urgent' ? 'alert' : 'status'} className="ds-card px-4 py-3" data-severity={top.severity} data-testid="announcement-banner" style={{ borderColor: top.severity === 'urgent' ? 'var(--ds-scarlet)' : top.severity === 'atentie' ? 'var(--ds-warn)' : 'var(--ds-brand)', background: top.severity === 'urgent' ? 'var(--ds-scarlet-tint)' : top.severity === 'atentie' ? 'var(--ds-warn-tint)' : 'var(--ds-brand-tint)' }}>
          <p className="ds-title" style={{ color: top.severity === 'urgent' ? 'var(--ds-scarlet-ink)' : undefined }}>{top.title}</p>
          <p className="ds-body">{top.text}</p>
          <p className="ds-subtitle mt-1">{t(`ctl.ann.sev.${top.severity}`)} · {t('ctl.prog.until', { end: clockLabel(top.valid_until) })}</p>
        </div>
      )}
      <button type="button" className="ds-link text-left text-sm" aria-expanded={open} onClick={() => setOpen((o) => !o)} data-testid="announcements-toggle">{t('ctl.ann.listN', { n: data.list.length })}</button>
      {open && (
        <ul className="grid gap-2" aria-label={t('ctl.ann.listAria')}>
          {data.list.map((a) => (
            <li key={a.id} className="ds-card px-4 py-3" data-testid="announcement-row">
              <div className="flex items-center justify-between gap-2">
                <span className="ds-title min-w-0">{a.title}</span>
                <Badge tone={a.severity === 'urgent' ? 'scarlet' : a.severity === 'atentie' ? 'warn' : 'brand'}>{t(`ctl.ann.sev.${a.severity}`)}</Badge>
              </div>
              <p className="ds-body">{a.text}</p>
              <p className="ds-subtitle">{tr(lang, a.target_label)}{a.targeted && a.target_label !== 'toți participanții' ? ` · ${t('ctl.ann.inZone')}` : ''} · {t('ctl.prog.until', { end: clockLabel(a.valid_until) })}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
