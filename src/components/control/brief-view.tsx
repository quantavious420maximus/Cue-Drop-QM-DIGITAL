'use client'

import './brief.css'
import Link from 'next/link'
import { useState } from 'react'
import type { BriefFacts } from '../../domain/control/brief'
import { useT } from '../../lib/i18n/client'
import { localeOf } from '../../lib/i18n/lang'
import { tr } from '../../lib/i18n/glossary-control'
import { Badge } from '../ds/badge'
import { Button } from '../ds/button'

const SEV_EN: Record<string, string> = { 'de urmărit': 'to watch', importantă: 'important', urgentă: 'urgent' }

interface Written {
  text: string
  label: string
  source: 'claude' | 'local'
  facts: BriefFacts
  generated_at: string
}

/**
 * „Brief de tură”: what happened in the last hours, what is open, what is expected and who comes on shift, for the scope of the session. It opens
 * with the text the local templates write from the facts (always right about its numbers, labelled „rezumat local”); „Scrie cu Claude” asks for the
 * same facts in better prose, and the text is shown only if every number in it is one of the facts. Printable.
 */
export function BriefView({ facts, localText }: { facts: BriefFacts; localText: string }) {
  const { t, lang } = useT()
  const [shown, setShown] = useState<{ text: string; label: string; source: 'claude' | 'local' }>({ text: localText, label: t('brief.local'), source: 'local' })
  const [current, setCurrent] = useState<BriefFacts>(facts)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)

  const write = async () => {
    setBusy(true)
    setNote(null)
    try {
      const res = await fetch('/api/brief', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}', cache: 'no-store' })
      const body = (await res.json().catch(() => null)) as (Written & { error?: string }) | null
      if (!res.ok || !body || typeof body.text !== 'string') setNote(body?.error ?? t('brief.cantWrite'))
      else {
        setShown({ text: body.text, label: body.label, source: body.source })
        setCurrent(body.facts)
        if (body.source === 'local') setNote(t('brief.ungrounded'))
      }
    } catch {
      setNote(t('brief.offline'))
    }
    setBusy(false)
  }

  const f = current
  return (
    <article className="brief ds-container" data-testid="brief">
      <header className="brief-head">
        <div>
          <h1 className="text-title2 font-semibold tracking-[-0.02em]">{t('brief.title')}</h1>
          <p className="ds-body">{t('brief.meta', { scope: tr(lang, f.scope), clock: f.clock, hours: f.hours, source: t(`brief.src.${f.source}` as const) })}</p>
        </div>
        <div className="brief-actions no-print">
          <Badge tone={shown.source === 'claude' ? 'brand' : 'neutral'} pill data-testid="brief-label">{shown.label}</Badge>
          <Button variant="primary" size="sm" onClick={write} disabled={busy} data-testid="brief-write">{busy ? t('brief.writing') : t('brief.write')}</Button>
          <Button variant="secondary" size="sm" onClick={() => window.print()} data-testid="brief-print">{t('brief.print')}</Button>
          <Link className="ds-link text-caption" href="/control">{t('brief.back')}</Link>
        </div>
      </header>

      {note && <p role="status" className="brief-note no-print" data-testid="brief-note">{note}</p>}

      <section className="brief-text ds-card" aria-label={t('brief.textLabel')} data-source={shown.source}>
        {shown.text.split(/\n{2,}/).map((p, i) => (
          <p key={i}>{p}</p>
        ))}
        <p className="brief-foot">{shown.label}. {t('brief.foot')}</p>
      </section>

      <section className="brief-facts" aria-label={t('brief.factsLabel')}>
        <h2 className="ds-title">{t('brief.factsTitle')}</h2>
        <dl className="brief-grid">
          <div><dt>{t('brief.f.inside')}</dt><dd className="ds-num">{f.happened.inside.toLocaleString(localeOf(lang))}</dd></div>
          <div><dt>{t('brief.f.entered')}</dt><dd className="ds-num">{f.happened.entered.toLocaleString(localeOf(lang))}</dd></div>
          <div><dt>{t('brief.f.open')}</dt><dd className="ds-num">{f.open.total}</dd></div>
          <div><dt>{t('brief.f.soon')}</dt><dd className="ds-num">{f.forecast.alerts.length}</dd></div>
          <div><dt>{t('brief.f.starting')}</dt><dd className="ds-num">{f.next_shift.starting_in_two_hours}</dd></div>
          <div><dt>{t('brief.f.ending')}</dt><dd className="ds-num">{f.next_shift.ending_in_two_hours}</dd></div>
        </dl>
        {f.open.items.length > 0 && (
          <ul className="brief-list">
            {f.open.items.map((i) => (
              <li key={`${i.place}-${i.headline}`} className="text-ink-3"><span className="text-ink">{tr(lang, i.headline)}</span>{' '}{t('brief.item', { severity: (lang === 'en' ? (SEV_EN[i.severity] ?? i.severity) : i.severity), minutes: i.minutes })}</li>
            ))}
          </ul>
        )}
      </section>
    </article>
  )
}
