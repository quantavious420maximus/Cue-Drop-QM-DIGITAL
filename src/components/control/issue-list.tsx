'use client'

import { useState, type ReactNode } from 'react'
import { financeGroups, splitIssues } from '../../domain/control/issue-groups'
import type { MutedIssue } from '../../domain/control/scope'
import type { Action } from '../../domain/control/types'
import type { IssueCard } from '../../domain/control/view'
import { attentionOrder } from './map-layers'
import type { DispatchRow } from '../../domain/teren/dispatch'
import { IssueCardView } from './issue-card'
import type { ShortIssue } from './issue-short'
import { useT } from '../../lib/i18n/client'
import { formatMoney } from '../../lib/i18n/lang'
import { tr } from '../../lib/i18n/glossary-control'

const isOpen = (c: IssueCard): boolean => c.progress?.stage !== 'rezolvat'

interface Props {
  ready?: ReactNode
  resume?: ReactNode
  cards: IssueCard[]
  leaving: IssueCard[]
  muted: MutedIssue[]
  at: string
  selectedPlace: string | null
  inZone: boolean
  /** The post the session writes as, for the messages and handoffs a card offers. */
  writer: string | null
  onSelect(placeId: string): void
  onAct(card: IssueCard, action: Action): Promise<string | null>
  onSent(): void
  /** The cursor looks at another moment: actions are shown but cannot be used. */
  frozen?: boolean
  onReplay?(key: string): void
  /** Every request of the session's scope; each card shows the ones of its issue. */
  dispatches?: DispatchRow[]
  /** The short title of a card (the place and its condition), from the room's own figures. */
  shortOf?(card: IssueCard): ShortIssue | null
  /** The pages of the console are open to this session. */
  links?: boolean
}

/** Show intervention, progress and review as separate groups without hiding active incidents behind a tab. */
export function IssueList({ ready, resume, cards, leaving, muted, at, selectedPlace, inZone, writer, onSelect, onAct, onSent, frozen = false, onReplay, dispatches = [], shortOf, links = false }: Props) {
  const { t, lang } = useT()
  const en = lang === 'en'
  const [openGroups, setOpenGroups] = useState<ReadonlySet<string>>(new Set())
  const cardsBy = splitIssues(cards)
  const leavingBy = splitIssues(leaving)
  const ordered = cardsBy.operational.filter(c => !c.progress).sort(attentionOrder)
  const ongoing = cardsBy.operational.filter(c => !!c.progress)
  const financeCount = cardsBy.financiar.filter(isOpen).length
  const urgentAccounts = cardsBy.financiar.filter(c => c.severity === 3 && isOpen(c))
  const groups = financeGroups(cardsBy.financiar).sort((a,b) => Number(b.cards.some(c => c.severity === 3)) - Number(a.cards.some(c => c.severity === 3)))
  const toggle = (id: string) =>
    setOpenGroups((s) => {
      const next = new Set(s)
      if (!next.delete(id)) next.add(id)
      return next
    })
  const view = (c: IssueCard, out: boolean, featured = false) => <IssueCardView resume={resume} featured={featured} key={`${c.key}${out ? ':out' : ''}`} card={c} at={at} selected={selectedPlace === c.work_point_id} leaving={out} writer={writer} frozen={frozen} short={shortOf?.(c) ?? null} links={links} dispatches={dispatches.filter((d) => d.issue_key === c.key)} onReplay={onReplay ? () => onReplay(c.key) : undefined} onSelect={() => onSelect(c.work_point_id)} onAct={(a) => onAct(c, a)} onSent={onSent} />
  return (
    <div className="ec-issues">
      <div id="issue-panel-operational" className="ec-open" data-testid="issue-panel-operational">
        {ordered.length === 0 && (
          <div className="ec-calm">
            <span className="ec-clear"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>
            {inZone ? (en ? 'No new incidents in this area' : 'Fără incidente noi în zonă') : (en ? 'No new incidents on site' : 'Fără incidente noi pe teren')}</span>
            {ongoing.length === 0 && muted.length === 0 && ready}
          </div>
        )}
        {ordered.map((card, index) => view(card, false, index === 0))}
        {muted.map(m => <p key={m.key} className="muted-line ds-body">{tr(lang, m.text)}</p>)}
      </div>
      {(ongoing.length > 0 || leavingBy.operational.length > 0) && <section>
        <h3 className="ec-subhead">{en ? 'Progress' : 'În desfășurare'}</h3>
        {ongoing.map(c => view(c, false))}
        {leavingBy.operational.map(c => view(c, true))}
      </section>}
      <h3 className="ec-subhead">{en ? 'Review' : 'De verificat'}</h3>
      {(!inZone || financeCount > 0) && <details className="ec-finance">
        <summary className="ec-row" data-testid="issue-tab-financiar">
          <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><ellipse cx="9" cy="7" rx="7" ry="3"/><path d="M2 7v9c0 3 7 4 11 2M2 12c0 2 4 3 7 3m7-8v4"/><circle cx="17" cy="16" r="5"/></svg>
          <span>{t('ctl.tab.financiar')}{urgentAccounts.length > 0 && <small className="ec-finance-note">{urgentAccounts.length} {en ? 'high priority' : 'cu prioritate ridicată'}</small>}</span>
          <span data-testid="issue-count-financiar">{financeCount}</span><span aria-hidden="true">›</span>
        </summary>
        <div id="issue-panel-financiar" className="grid gap-2">
          {groups.length === 0 && <p className="ds-subtitle px-1">{t('ctl.list.noFinance')}</p>}
          {groups.map((g) => {
            const open = openGroups.has(g.department_id)
            const panel = `fin-group-${g.department_id}`
            return (
              <section key={g.department_id} className="ds-card" data-testid="finance-group">
                <button type="button" className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left" aria-expanded={open} aria-controls={panel} onClick={() => toggle(g.department_id)}>
                  <span className="min-w-0">
                    <span className="ds-title block truncate">{tr(lang, g.department)}</span>
                    <span className="ds-subtitle block">{t('ctl.list.group', { n: g.cards.length, issues: g.cards.length === 1 ? t('ctl.list.issue1') : t('ctl.list.issues'), total: lang === 'ro' ? g.total_text : formatMoney(lang, g.total) })}</span>
                  </span>
                  <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" className="shrink-0 text-ink-3" style={{ transform: open ? 'rotate(90deg)' : 'none', transition: 'transform var(--ds-dur-sheet) var(--ds-ease-smooth)' }}><path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>
                {open && (
                  <div id={panel} className="grid grid-cols-[minmax(0,1fr)] gap-2.5 px-2 pb-2">
                    {g.cards.map((c) => view(c, false))}
                  </div>
                )}
              </section>
            )
          })}
        </div>
      </details>}

    </div>
  )
}
