'use client'

import Link from 'next/link'
import { useState, type ReactNode } from 'react'
import type { Action } from '../../domain/control/types'
import type { ChainPerson, IssueCard } from '../../domain/control/view'
import { clockLabel } from '../../lib/live-client'
import { IssueMessaging } from '../mesaje/issue-messaging'
import { Badge } from '../ds/badge'
import { Button } from '../ds/button'
import { Progress } from '../ds/progress'
import { Tooltip } from '../ds/tooltip'
import { useFrozenTip } from './frozen'
import type { DispatchRow } from '../../domain/teren/dispatch'
import { DispatchChip, DispatchList } from './dispatch-chips'
import type { ShortIssue } from './issue-short'
import { useT } from '../../lib/i18n/client'
import type { TFn } from '../../lib/i18n'
import { tr } from '../../lib/i18n/glossary-control'

/** Scarlet is for what is urgent only; the two lower levels are amber and blue. */
const SEVERITY = { 1: { label: 'ctl.sev.1', tone: 'brand', color: 'var(--ds-brand)' }, 2: { label: 'ctl.sev.2', tone: 'warn', color: 'var(--ds-warn)' }, 3: { label: 'ctl.sev.3', tone: 'scarlet', color: 'var(--ds-scarlet)' } } as const

const minutesAgo = (since: string, at: string, t: TFn): string => {
  const m = Math.max(0, Math.round((Date.parse(at) - Date.parse(since)) / 60_000))
  return m < 1 ? t('ctl.ago.now') : m < 60 ? t('ctl.ago.min', { m }) : m < 48 * 60 ? t('ctl.ago.hours', { h: Math.floor(m / 60) }) : t('ctl.ago.days', { d: Math.floor(m / 1440) })
}

function Who({ p, label }: { p: ChainPerson | null; label: string }) {
  const { t } = useT()
  return (
    <li className="min-w-0">
      <p className="ds-body">{label}</p>
      {p ? (
        <p className="ds-subtitle truncate" title={`${p.holder}, ${p.work_point}`}>
          <span className={`live-dot ${p.on_duty ? 'on' : ''}`} style={{ marginTop: 0, marginRight: 4 }} aria-hidden="true" />
          {p.title}
        </p>
      ) : (
        <p className="ds-subtitle">{t('ctl.nobody')}</p>
      )}
    </li>
  )
}

/** Who must talk to whom, as a small flow: a observat, răspunde, se coordonează cu, hotărăște. */
function Flow({ card }: { card: IssueCard }) {
  const { t } = useT()
  const c = card.chain
  return (
    <ol className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-line pt-3" aria-label={t('ctl.flow.aria')}>
      <Who p={c.noticed_by} label={t('ctl.flow.noticed')} />
      <Who p={c.first_responder} label={t('ctl.flow.responds')} />
      <li className="min-w-0">
        <p className="ds-body">{t('ctl.flow.coordinates')}</p>
        <p className="ds-subtitle truncate" title={c.coordinates_with.map((p) => `${p.title} (${p.holder})`).join(', ')}>{c.coordinates_with.map((p) => p.title).join(', ') || t('ctl.nobody')}</p>
      </li>
      <Who p={c.decides} label={t('ctl.flow.decides')} />
    </ol>
  )
}

function Confirm({ card, action, busy, error, onBack, onSend }: { card: IssueCard; action: Action; busy: boolean; error: string | null; onBack(): void; onSend(): void }) {
  const { t, lang } = useT()
  return (
    <div className="mt-3 rounded-ctl border border-brand/50 bg-brand-tint p-3 text-body" role="group" aria-label={t('ctl.confirm')}>
      <p className="ds-title">{tr(lang, action.label)}</p>
      {action.people.length > 0 && (
        <ul className="ds-body mt-1">
          {action.people.map((p) => (
            <li key={p.post_id}>{t('ctl.confirm.person', { holder: p.holder, title: p.title, from: p.from_work_point_id })}</li>
          ))}
        </ul>
      )}
      {action.kind === 'trimite_echipa' && <p className="ds-body mt-1">{t('ctl.confirm.stay', { n: action.stay_behind })}</p>}
      {action.warning && <p className="mt-1 text-xs text-warn-ink">{tr(lang, action.warning)}</p>}
      <p className="mt-2">{t('ctl.expected', { effect: tr(lang, action.effect) })}</p>
      <p className="ds-body mt-1">{t('ctl.confirm.decides', { who: card.chain.decides?.title ?? t('ctl.confirm.chain') })}</p>
      {error && <p role="alert" className="mt-1 text-xs text-scarlet-ink">{error}</p>}
      <div className="mt-2 flex gap-2">
        <Button variant="primary" onClick={onSend} disabled={busy}>{busy ? t('ctl.sending') : t('ctl.send')}</Button>
        <Button variant="secondary" onClick={onBack} disabled={busy}>{t('ctl.back')}</Button>
      </div>
    </div>
  )
}

/** One issue of „Ce cere atenție”: headline, place, since when, the chain as a flow. It opens in place to its actions, then a confirmation, then a progress state. */
export function IssueCardView({ card, resume, featured = false, at, selected, leaving, writer = null, frozen = false, dispatches = [], short = null, links = false, onReplay, onSelect, onAct, onSent }: { card: IssueCard; resume?: ReactNode; featured?: boolean; /** The place and its condition in a few words, for the title line; the whole sentence then moves into the detail. Null: the sentence is the title. */ short?: ShortIssue | null; /** The pages of the console are open to this session: the card links the exact record (the decision, the department's invoices or budget). */ links?: boolean; /** The people asked to go for this issue, with their state. */ dispatches?: DispatchRow[]; at: string; selected: boolean; leaving: boolean; /** The cursor looks at another moment: the actions are shown but cannot be used. */ frozen?: boolean; /** „Redă”: plays the issue from its start to its end. */ onReplay?(): void; /** The post the session writes as: with it the card offers „Scrie-i celui care răspunde” and „Predă către…”. */ writer?: string | null; onSelect(): void; onAct(action: Action): Promise<string | null>; onSent?(): void }) {
  const { t, lang } = useT()
  const frozenTip = useFrozenTip()
  const [open, setOpen] = useState(false)
  const [chosen, setChosen] = useState<Action | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const sev = SEVERITY[card.severity]
  const progress = card.progress
  const send = async () => {
    if (!chosen) return
    setBusy(true)
    setError(await onAct(chosen))
    setBusy(false)
    setChosen(null)
  }
  const canAct = card.actions.length > 0 && !progress
  const headline = tr(lang, card.headline.replace(', ajunge cam 999 de minute', ''))
  const en = lang === 'en'
  const gate = card.kind === 'coada_poarta' || card.kind === 'coada_inainte_de_scena' || card.kind === 'raport_coada'
  const stock = card.kind === 'stoc_scazut' || card.kind === 'raport_stoc'
  const crowd = card.kind === 'sector_aglomerat'
  const kindLabel = gate ? (en ? 'Entrance queue' : 'Coadă la intrare')
    : stock ? (en ? 'Low stock' : 'Stoc scăzut') : crowd ? (en ? 'Crowded area' : 'Zonă aglomerată')
    : card.kind === 'intarziere_artist' ? (en ? 'Delayed show' : 'Concert întârziat') : t(sev.label)
  const actionLabel = gate ? (en ? 'Check access team' : 'Verifică echipa de acces')
    : stock ? (en ? 'Check supplies' : 'Verifică aprovizionarea') : (en ? 'Review incident' : 'Verifică situația')
  const brief = short && short.condition !== null ? short : null
  // a person who refused or did not answer needs the desk: the list is then open whatever the card is; otherwise a closed card says it in one line
  const needsDesk = dispatches.some((d) => d.proposal !== null || d.state === 'refuzat' || d.state === 'fara_raspuns')
  const dispatchStates = [...new Map(dispatches.map((d) => [`${d.state}:${d.simulated}`, d])).values()]
  const recordHref = !links ? null : card.kind === 'factura_restanta' && card.finance ? `/consola/facturi?dep=${encodeURIComponent(card.finance.department_id)}&stare=restante` : card.kind === 'buget_depasit' && card.finance ? `/consola/bugete?dep=${encodeURIComponent(card.finance.department_id)}` : null
  return (
    <article data-featured={featured} className="issue-card ds-card p-3.5" data-leaving={leaving} data-severity={card.severity} data-selected={selected ? 'true' : undefined} data-tone={card.severity === 3 && !progress ? 'urgent' : undefined} style={{ borderColor: selected ? 'var(--ds-brand)' : undefined, boxShadow: selected ? '0 0 0 1px var(--ds-brand), var(--ds-shadow-1)' : undefined }}>
      {featured ? <button type="button" className="ec-feature" aria-expanded={open} onClick={() => { if (!open) onSelect(); setOpen(!open) }}>
        <span className="ec-warn">
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d="M12 3 2 20h20ZM12 10v4m0 3v.1"/></svg>
          {kindLabel}{card.severity === 3 && kindLabel !== t(sev.label) && ' · ' + t(sev.label)}
        </span>
        <strong className="ec-feature-title" data-testid="issue-title">{card.place}</strong>
        <span className="ec-feature-text" data-testid="issue-condition">{brief?.condition || headline}</span>
        <span className="ec-primary">{open ? (en ? 'Hide details' : 'Ascunde detaliile') : actionLabel}<span aria-hidden="true">{open ? '↑' : '→'}</span></span>
      </button> : (
      <button type="button" className="flex w-full items-start gap-3 text-left" onClick={() => { onSelect(); setOpen((o) => !o) }} aria-expanded={open}>
        <span aria-hidden="true" className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ background: progress ? 'var(--ds-ok)' : sev.color, boxShadow: '0 2px 4px rgb(15 27 42 / 0.25)' }} />
        <span className="min-w-0 flex-1">
          <span className="flex items-start justify-between gap-2">
            {brief ? (
              <span className="issue-title ds-title" title={headline} data-testid="issue-title">{brief.title}</span>
            ) : (
              <span className="issue-title ds-title" data-long="true" title={headline}>{headline}</span>
            )}
            <Badge tone={progress ? 'ok' : sev.tone} className="mt-0.5 shrink-0">{progress ? t('ctl.inProgress') : t(sev.label)}</Badge>
          </span>
          <span className="issue-when ds-subtitle block">{brief ? <><span className="issue-cond" data-testid="issue-condition">{brief.condition}</span>{' · '}</> : `${card.place} · `}{minutesAgo(card.since, at, t)}{Date.parse(at) - Date.parse(card.since) < 48 * 3_600_000 ? `, ${t('ctl.since', { clock: clockLabel(card.since) })}` : ''}</span>
        </span>
      </button>
      )}
      {featured && open && <p className="ds-subtitle mt-2">{minutesAgo(card.since, at, t)} · {t('ctl.since', { clock: clockLabel(card.since) })}</p>}
      {/* the whole sentence of the issue is the first line of its detail */}
      {brief && (
        <div className="reveal" data-open={open} inert={!open}>
          <div className="reveal-inner"><p className="ds-body mt-2" data-testid="issue-sentence">{headline}</p></div>
        </div>
      )}
      {/* the chain is the detail level: it is in the card, folded away until the card is opened (the row grows by a grid track) */}
      {!progress?.stage.startsWith('rezolvat') && (
        <div className="reveal" data-open={open} inert={!open}>
          <div className="reveal-inner"><Flow card={card} /></div>
        </div>
      )}
      {card.density && open && (
        <div className="mt-2 rounded-ctl border border-edge bg-canvas px-3 py-2" data-testid="density-step">
          <p className="ds-title">{t('ctl.density', { step: tr(lang, card.density.step), d: lang === 'ro' ? String(card.density.density).replace('.', ',') : String(card.density.density) })}</p>
          <p className="ds-body mt-1">{t('ctl.procedure', { text: tr(lang, card.density.procedure) })}</p>
          <p className="ds-body mt-1">{t('ctl.recommended')} {tr(lang, card.density.recommended)}</p>
        </div>
      )}
      {card.report && (
        <p className="issue-note ds-body mt-2" data-open={open} data-testid="report-note">{card.report.note ? t('ctl.report.note', { note: card.report.note }) : t('ctl.report.none')}</p>
      )}
      {progress && (
        <div className="mt-3" role="status">
          <p className="ds-title" style={{ color: progress.stage === 'rezolvat' ? 'var(--ds-ok-ink)' : 'var(--ds-brand-ink)' }}>{t(`ctl.stage.${progress.stage}`)}</p>
          <Progress className="mt-1.5" tone={progress.stage === 'rezolvat' ? 'ok' : undefined} value={progress.stage === 'pe_drum' ? 0.35 : progress.stage === 'se_degajeaza' ? 0.75 : 1} />
          <p className="ds-body mt-1">{tr(lang, progress.label)}</p>
        </div>
      )}
      {open && frozen && canAct && <div className="ec-review mt-3">
        <p className="ds-body">{en ? 'Viewing a snapshot. Actions are available in the present.' : 'Consulți un alt moment. Acțiunile sunt disponibile doar în prezent.'}</p>
        {resume}
      </div>}
      {open && canAct && !chosen && (
        <ul className="mt-3 grid gap-1.5" aria-label={t('ctl.actions')}>
          {card.actions.map((a) => (
            <li key={a.kind}>
              <Tooltip tip={frozen ? frozenTip : tr(lang, a.effect)} className="w-full">
                <button type="button" className="ds-row w-full border border-edge bg-surface text-left hover:border-brand disabled:opacity-50" disabled={frozen} aria-disabled={frozen} data-testid="issue-action" onClick={() => { setError(null); setChosen(a) }}>
                  <span className="ds-title block">{tr(lang, a.label)}</span>
                  <span className="ds-body block">{tr(lang, a.effect)}</span>
                </button>
              </Tooltip>
            </li>
          ))}
        </ul>
      )}
      {open && !canAct && !progress && (
        <p className="ds-body mt-2">
          {card.kind === 'factura_restanta' || card.kind === 'buget_depasit' ? t('ctl.financeOnly') : t('ctl.notDecider')}
        </p>
      )}
      {open || needsDesk ? (
        <DispatchList rows={dispatches} frozen={frozen} onChanged={() => onSent?.()} />
      ) : dispatches.length > 0 ? (
        <p className="issue-people mt-2 flex flex-wrap items-center gap-1.5" data-testid="issue-people">
          <span className="ds-body">{t('iss.people', { n: dispatches.length })}</span>
          {dispatchStates.map((d) => (
            <span key={`${d.state}:${d.simulated}`} className="inline-flex items-center gap-1">
              <DispatchChip row={d} />
              {dispatchStates.length > 1 && <span className="ds-body tabular-nums">{dispatches.filter((x) => x.state === d.state && x.simulated === d.simulated).length}</span>}
            </span>
          ))}
        </p>
      ) : null}
      {progress && links && open && (
        <p className="mt-2"><Link className="org-link text-footnote" href={`/consola/decizii?punct=${encodeURIComponent(card.work_point_id)}#${encodeURIComponent(progress.decision_id)}`} title={t('life.decision.title', { id: progress.decision_id })} data-testid="issue-decision">{t('life.decision', { id: progress.decision_id })}</Link></p>
      )}
      {recordHref && open && (
        <p className="mt-2"><Link className="org-link text-footnote" href={recordHref} data-testid="issue-record">{t(card.kind === 'buget_depasit' ? 'lnk.budget' : 'lnk.invoices')}</Link></p>
      )}
      {onReplay && open && !chosen && (
        <div className="mt-2">
          <Button variant="secondary" size="sm" onClick={onReplay} data-testid="replay-issue">{t('ctl.replay')}</Button>
          <span className="ds-body ml-2">{t('ctl.replay.note')}</span>
        </div>
      )}
      {open && !chosen && <IssueMessaging card={card} writer={writer} onSent={() => onSent?.()} />}
      {chosen && <Confirm card={card} action={chosen} busy={busy} error={error} onBack={() => setChosen(null)} onSend={send} />}
      {!chosen && error && <p role="alert" className="mt-2 text-xs text-scarlet-ink">{error}</p>}
    </article>
  )
}
