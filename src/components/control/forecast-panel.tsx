'use client'

import { useState } from 'react'
import type { DayIssue } from '../../domain/control/day'
import type { PredictiveAlert, AccuracyView } from '../../domain/control/predictive'
import type { ControlView } from '../../domain/control/view'
import { useFrozenTip } from './frozen'
import { Badge } from '../ds/badge'
import { Button } from '../ds/button'
import { Tooltip } from '../ds/tooltip'
import { useT } from '../../lib/i18n/client'
import type { TFn } from '../../lib/i18n'
import { tr } from '../../lib/i18n/glossary-control'

const basisText = (t: TFn, basis: 'programme' | 'trend' | 'mixed'): string => t(`ctl.basis.${basis}`)
const pct = (n: number): string => `${Math.round(n * 100)}%`

function Caret({ open }: { open: boolean }) {
  return (
    <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" className="shrink-0 text-ink-3" style={{ transform: open ? 'rotate(90deg)' : 'none', transition: 'transform var(--ds-dur-sheet) var(--ds-ease-smooth)' }}>
      <path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

const valueText = (a: PredictiveAlert, n: number, t: TFn, num: (n: number) => string): string => (a.unit === '%' ? `${n}%` : t('ctl.people', { n: num(n) }))

function AlertRow({ alert, frozen, onAccept, onSelect }: { alert: PredictiveAlert; frozen: boolean; onAccept(a: PredictiveAlert): Promise<string | null>; onSelect(id: string): void }) {
  const { t, lang, num } = useT()
  const frozenTip = useFrozenTip()
  const [step, setStep] = useState<'idle' | 'confirm'>('idle')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const act = alert.action
  const send = async () => {
    setBusy(true)
    const e = await onAccept(alert)
    setBusy(false)
    if (e) setError(e)
    else {
      setDone(true)
      setStep('idle')
    }
  }
  const disabled = frozen || !alert.can_accept
  return (
    <li className="upcoming-row" data-testid="upcoming-alert" data-kind={alert.kind}>
      <button type="button" className="block w-full text-left" onClick={() => onSelect(alert.work_point_id)}>
        <span className="ds-title block">{tr(lang, alert.headline)}</span>
        <span className="ds-subtitle block">
          {t('ctl.alert.range', { value: valueText(alert, alert.expected, t, num), low: alert.low, high: `${alert.high}${alert.unit === '%' ? '%' : ''}`, confidence: tr(lang, alert.confidence), basis: basisText(t, alert.basis) })}
        </span>
      </button>
      {done ? (
        <p className="ds-body mt-2 text-ok-ink" role="status">{t('ctl.alert.done')}</p>
      ) : act ? (
        <div className="mt-2">
          <p className="ds-body"><strong className="font-semibold text-ink">{t('ctl.recommended')}</strong> {tr(lang, act.label)}</p>
          {alert.nearest.length > 0 && (
            <ul className="ds-body mt-1" aria-label={t('ctl.alert.nearest')}>
              {alert.nearest.slice(0, 4).map((p) => (
                <li key={p.post_id}>{t('ctl.alert.person', { holder: p.holder, title: p.title, from: p.from, s: p.walk_seconds })}</li>
              ))}
            </ul>
          )}
          {step === 'confirm' ? (
            <div className="upcoming-confirm" role="group" aria-label={t('ctl.confirm')}>
              <p className="ds-body">{t('ctl.alert.confirm', { effect: tr(lang, act.effect) })}</p>
              {error && <p role="alert" className="text-xs text-scarlet-ink">{error}</p>}
              <div className="mt-2 flex gap-2">
                <Button variant="primary" size="sm" onClick={send} disabled={busy}>{busy ? t('ctl.sending') : t('ctl.alert.apply')}</Button>
                <Button variant="secondary" size="sm" onClick={() => setStep('idle')} disabled={busy}>{t('ctl.back')}</Button>
              </div>
            </div>
          ) : (
            <div className="mt-2">
              <Tooltip tip={frozen ? frozenTip : alert.can_accept ? t('ctl.alert.runs') : t('ctl.alert.other')}>
                <Button variant="secondary" size="sm" disabled={disabled} onClick={() => { setError(null); setStep('confirm') }} data-testid="accept-forecast">{t('ctl.alert.see')}</Button>
              </Tooltip>
            </div>
          )}
        </div>
      ) : (
        <p className="ds-body mt-1">{t('ctl.alert.watch')}</p>
      )}
    </li>
  )
}

/**
 * „Urmează”: what the forecast takes over a threshold within the hour. A separate kind from the issues, in its own block with a calm, sky blue
 * treatment, never scarlet and never counted in „Probleme deschise”. Each alert says what, when, how sure, what is recommended and who is nearest;
 * taking the recommendation runs the normal action.
 */
export function UpcomingBlock({ alerts, frozen, onAccept, onSelect, defaultOpen = true }: { alerts: PredictiveAlert[]; frozen: boolean; onAccept(a: PredictiveAlert): Promise<string | null>; onSelect(id: string): void; /** Event Control keeps it to one row until asked: the issues come first. */ defaultOpen?: boolean }) {
  const { t } = useT()
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section className="upcoming ds-card mx-3 mb-3" aria-label={t('ctl.upcoming')} data-testid="upcoming">
      <h3 className="board-head !pb-1">
        <button type="button" className="board-toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          <Caret open={open} />
          <span className="ds-title">{t('ctl.upcoming')}</span>
          <Badge pill tone="brand" className="tabular-nums" data-testid="upcoming-count">{alerts.length}</Badge>
          <span className="ds-body ml-auto">{t('ctl.upcoming.note')}</span>
        </button>
      </h3>
      {open && (
        <ul className="grid gap-2 px-2 pb-2">
          {alerts.length === 0 && <li className="ds-subtitle px-2 pb-1">{t('ctl.upcoming.empty')}</li>}
          {alerts.map((a) => (
            <AlertRow key={a.key} alert={a} frozen={frozen} onAccept={onAccept} onSelect={onSelect} />
          ))}
        </ul>
      )}
    </section>
  )
}

/** „Prognoză”: the busiest sectors in 30 and 60 minutes, with the band; and „Cât de bună a fost prognoza”: the forecast of 30 minutes ago against what happened. */
export function ForecastBoard({ view, nameOf, accuracy, bare }: { view: ControlView; nameOf(id: string): string; accuracy: AccuracyView | null; /** Inside a tab of Event Control: open, without its own card and heading. */ bare?: boolean }) {
  const { t, lang } = useT()
  const [chosen, setOpen] = useState(false)
  const open = bare || chosen
  const [acc, setAcc] = useState(false)
  const top = [...view.forecast.sectors].sort((a, b) => Math.max(...b.points.map((p) => p.high)) - Math.max(...a.points.map((p) => p.high))).slice(0, 4)
  if (top.length === 0) return null
  return (
    <section className={bare ? 'board-bare' : 'board ds-card'} aria-label={t('ctl.forecast')} data-testid="forecast-board">
      {bare ? (
        <p className="ds-body px-3 pb-1">{t('ctl.forecast.note')}</p>
      ) : (
        <h3 className="board-head">
          <button type="button" className="board-toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            <Caret open={open} />
            <span className="ds-title">{t('ctl.forecast')}</span>
            <span className="ds-body ml-auto">{t('ctl.forecast.note')}</span>
          </button>
        </h3>
      )}
      {open && (
        <div className="grid gap-1 px-3 pb-2">
          {top.map((p) => (
            <div key={p.id} className="grid gap-0.5 py-1" data-testid="forecast-row">
              <div className="flex items-baseline justify-between gap-2">
                <span className="ds-title min-w-0 flex-1 truncate">{nameOf(p.id)}</span>
                <span className="ds-title ds-num">{pct(p.now)} → {pct(p.points[1].value)} → {pct(p.points[2].value)}</span>
              </div>
              <span className="ds-body ds-num">{t('ctl.forecast.row', { low: pct(p.points[1].low), high: pct(p.points[1].high), basis: basisText(t, p.basis) })}</span>
            </div>
          ))}
          {accuracy && (
            <div className="mt-1 border-t border-line pt-2">
              <button type="button" className="board-toggle" aria-expanded={acc} onClick={() => setAcc((o) => !o)} data-testid="accuracy-toggle">
                <Caret open={acc} />
                <span className="ds-title">{t('ctl.accuracy')}</span>
              </button>
              {acc && (
                <div className="mt-1 grid gap-1" data-testid="accuracy">
                  <p className="ds-body">{t('ctl.accuracy.text', { mae: accuracy.mae_points.toLocaleString(lang === 'ro' ? 'ro-RO' : 'en-GB') })}</p>
                  {accuracy.rows.map((r) => (
                    <p key={r.id} className="ds-body ds-num">
                      <strong className="font-semibold text-ink">{nameOf(r.id)}</strong>: {t('ctl.accuracy.row', { forecast: pct(r.forecast), low: pct(r.low), high: pct(r.high), actual: pct(r.actual) })} · {r.inside_band ? t('ctl.accuracy.in') : t('ctl.accuracy.out')}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  )
}

/** The issues of the day that ended (and the ones still open), each with „Redă”: the issue played from its start to its end, as a short film. */
export function DayIssuesBoard({ issues, clockOf, replaying, onReplay, bare }: { issues: DayIssue[]; clockOf(iso: string): string; replaying: boolean; onReplay(key: string): void; /** Inside a tab of Event Control: open, without its own card and heading. */ bare?: boolean }) {
  const { t } = useT()
  const [chosen, setOpen] = useState(false)
  const open = bare || chosen
  const rows = issues.filter((i) => i.acted || i.end !== null).slice(-8).reverse()
  if (rows.length === 0) return null
  return (
    <section className={bare ? 'board-bare' : 'board ds-card'} aria-label={t('ctl.day')} data-testid="day-issues">
      {bare ? (
        <p className="ds-body px-3 pb-1">{t('ctl.day.note', { n: rows.length })}</p>
      ) : (
        <h3 className="board-head">
          <button type="button" className="board-toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            <Caret open={open} />
            <span className="ds-title">{t('ctl.day')}</span>
            <span className="ds-body ml-auto">{t('ctl.day.note', { n: rows.length })}</span>
          </button>
        </h3>
      )}
      {open && (
        <ul className="grid gap-0.5 px-2 pb-1">
          {rows.map((r) => (
            <li key={`${r.key}-${r.start}`} className="flex items-center justify-between gap-2 px-1.5 py-1">
              <span className="min-w-0">
                <span className="ds-title block truncate">{r.place}</span>
                <span className="ds-body block">{t('ctl.day.from', { t: clockOf(r.start) })}, {r.end ? t('ctl.day.fixed', { t: clockOf(r.end) }) : t('ctl.day.open')}</span>
              </span>
              <Button variant="secondary" size="sm" disabled={replaying} onClick={() => onReplay(r.key)} data-testid="replay-day-issue">{t('ctl.replay')}</Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
