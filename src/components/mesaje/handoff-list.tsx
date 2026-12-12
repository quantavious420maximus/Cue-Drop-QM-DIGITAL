'use client'

import { useState } from 'react'
import type { HandoffRow } from '../../domain/mesaje/views'
import { Frozen } from '../control/frozen'
import { dueText, HandoffSteps } from './handoff-steps'
import { useT } from '../../lib/i18n/client'
import { tr } from '../../lib/i18n/glossary-control'

/**
 * The open handoffs of the session in „Ce cere atenție”: what is waiting for its department or post, and what it handed over. It starts closed with
 * its count, so a dozen handoffs do not push the issues down. Only the recipient has buttons.
 */
export function HandoffList({ rows, onOpenThread, onDone, frozen = false }: { rows: HandoffRow[]; onOpenThread(id: string): void; onDone(): void; /** The cursor looks at another moment: the steps are shown but cannot be taken. */ frozen?: boolean }) {
  const { t, lang } = useT()
  const [open, setOpen] = useState(false)
  if (rows.length === 0) return null
  const waiting = rows.filter((r) => r.direction === 'incoming').length
  return (
    <section className="ds-card mx-3 mb-3" aria-label={t('ctl.msg.handoffs')} data-testid="handoff-list">
      <button type="button" className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M3 8h17m-4-4 4 4-4 4M21 16H4m4 4-4-4 4-4"/></svg>
        <span className="ds-title">{lang === 'en' ? 'Team requests' : 'Cereri între echipe'}</span>
        <span className="tabular-nums" title={waiting > 0 ? t('ctl.msg.waiting', { n: waiting }) : undefined}>{rows.length}</span>
        <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" className="shrink-0 text-ink-3" style={{ transform: open ? 'rotate(90deg)' : 'none', transition: 'transform var(--ds-dur-sheet) var(--ds-ease-smooth)' }}><path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {open && (
        <ul className="grid gap-2 px-2 pb-2">
          {rows.map((r) => (
            <li key={r.id} className="rounded-ctl border border-edge bg-canvas px-3 py-2">
              <button type="button" className="block w-full text-left" onClick={() => onOpenThread(r.thread_id)}>
                <p className="ds-title">{r.subject}</p>
                <p className="ds-body">{r.direction === 'incoming' ? `${t('ctl.msg.toYou')} · ` : r.direction === 'outgoing' ? `${t('ctl.msg.byYou')} · ` : ''}{t('ctl.msg.fromTo', { from: r.from.title, to: r.to })} · {tr(lang, r.status_label)} · {t('ctl.msg.due', { due: dueText(r.due) })}</p>
              </button>
              <Frozen on={frozen}><HandoffSteps row={r} onDone={onDone} /></Frozen>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
