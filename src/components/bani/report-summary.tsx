'use client'

import { useState } from 'react'
import { Badge } from '../ds/badge'
import { Button } from '../ds/button'
import { useT } from '../../lib/i18n/client'
import { tr } from '../../lib/i18n/glossary-pages'

/**
 * The executive summary of the report. It opens with the text the local templates write from the facts (right about its numbers, labelled
 * „rezumat local”); „Scrie cu Claude” asks for the same facts in better prose, and the text is shown only if every number in it is a fact.
 * The request names the dataset the page was drawn from (`snapshot`): the server writes from that dataset or refuses, so the text and the tiles agree.
 */
export function ReportSummary({ localText, simulated, snapshot }: { localText: string; simulated: boolean; /** The dataset the page shows: the summary is written from it or not at all. */ snapshot: { taken_at: string; digest: string } }) {
  const { t, lang } = useT()
  const [shown, setShown] = useState<{ text: string; label: string; source: 'claude' | 'local' }>({ text: localText, label: 'rezumat local', source: 'local' })
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)

  const write = async () => {
    setBusy(true)
    setNote(null)
    try {
      const res = await fetch('/api/raport', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ taken_at: snapshot.taken_at, digest: snapshot.digest, lang }), cache: 'no-store' })
      const body = (await res.json().catch(() => null)) as { text?: string; label?: string; source?: 'claude' | 'local'; error?: string; stale?: boolean } | null
      if (res.status === 409 && body?.stale) setNote(t('pg.rep.stale'))
      else if (!res.ok || !body || typeof body.text !== 'string') setNote(body?.error ? tr(lang, body.error) : t('pg.rep.err'))
      else {
        setShown({ text: body.text, label: body.label ?? 'rezumat local', source: body.source ?? 'local' })
        if (body.source === 'local') setNote(t('pg.rep.fallback'))
        else if (lang !== 'ro') setNote(t('pg.rep.claudeInRo'))
      }
    } catch {
      setNote(t('pg.rep.offline'))
    }
    setBusy(false)
  }

  return (
    <section aria-label={t('pg.rep.summary')} className="grid gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="ds-section-title">{t('pg.rep.summary')}</h2>
        <span className="flex flex-wrap items-center gap-2 no-print">
          <Badge tone={shown.source === 'claude' ? 'brand' : 'neutral'} pill data-testid="report-label">{tr(lang, shown.label)}</Badge>
          <Button variant="primary" size="sm" onClick={write} disabled={busy} data-testid="report-write">{t(busy ? 'pg.rep.writing' : 'pg.rep.write')}</Button>
        </span>
      </div>
      {note && <p role="status" className="money-note no-print" data-testid="report-note">{note}</p>}
      <div className="ds-card money-summary" data-source={shown.source} data-snapshot={snapshot.digest}>
        {shown.text.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
        <p className="money-foot">{tr(lang, shown.label)}. {t('pg.rep.foot')}{simulated && <span className="sr-only"> {t('pg.rep.simulated')}</span>}</p>
      </div>
    </section>
  )
}
