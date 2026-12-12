'use client'

import type { QueuedAction } from '../../lib/eu-queue'
import type { TFn } from '../../lib/i18n'
import { useT } from '../../lib/i18n/client'
import { clockLabel } from '../../lib/live-client'
import { Button } from '../ds/button'
import { StaleSign } from '../live/live-bar'
import { NOT_WALKING_NOW, type EuQueue } from './use-eu-queue'
import { KIND_KEY, said } from './words'

/** What an action is, in the words of the buttons that made it. Never the note of a report. */
export function queuedLabel(t: TFn, a: QueuedAction): string {
  if (a.kind === 'accept') return t('pg.eu.q.answer', { what: t('pg.eu.ask.accept'), place: a.place })
  if (a.kind === 'refuse') return t('pg.eu.q.answer', { what: t('pg.eu.ask.decline'), place: a.place })
  if (a.kind === 'arrive') return t('pg.eu.q.arrive', { what: t('pg.eu.going.arrived'), place: a.place })
  return t('pg.eu.q.report', { kind: said(t, KIND_KEY, a.detail ?? '', a.detail ?? ''), place: a.place })
}

const stateText = (t: TFn, a: QueuedAction): string => {
  if (a.state === 'sending') return t('pg.eu.q.sending')
  if (a.state === 'check') return t('pg.eu.q.check')
  if (a.state === 'failed') return t('pg.eu.q.failed', { why: a.error === NOT_WALKING_NOW ? t('pg.eu.q.notWalking') : (a.error ?? '') })
  return t('pg.eu.q.waiting')
}

function WaitSign() {
  return (
    <svg className="eu-queued-sign" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  )
}

/**
 * What has not reached the server yet, at the top of every section of the phone page: each action with its state in words and the one thing a
 * person can do about it. An action is listed here until the server answers; it is never drawn as done.
 */
export function QueueStrip({ queue }: { queue: EuQueue }) {
  const { t } = useT()
  const { items, notices } = queue
  if (items.length === 0 && notices.length === 0) return null
  return (
    <section className="eu-queue" aria-label={t('pg.eu.q.title')} data-testid="eu-queue">
      {items.length > 0 && <p className="ds-subtitle">{t('pg.eu.q.title')} · {items.length}</p>}
      {items.length > 0 && (
        <ul className="grid gap-2">
          {items.map((a) => (
            <li key={a.id} className="eu-queued" data-state={a.state} data-kind={a.kind} data-testid="eu-queued">
              <div className="eu-queued-what">
                {a.state === 'check' || a.state === 'failed' ? <StaleSign className="eu-queued-sign" /> : <WaitSign />}
                <div className="grid min-w-0 gap-0.5">
                  <p className="ds-title">{queuedLabel(t, a)}</p>
                  <p className="ds-body" data-testid="eu-queued-state">{stateText(t, a)} <span className="eu-queued-since">{t('pg.eu.q.since', { t: clockLabel(new Date(a.created_at).toISOString()) })}</span></p>
                  {a.kind === 'report' && a.detail === 'ajutor' && a.state !== 'failed' && <p className="eu-queued-urgent" role="alert">{t('pg.eu.q.helpWarn')}</p>}
                </div>
              </div>
              {a.state === 'waiting' && <Button variant="secondary" className="eu-queued-btn" onClick={() => queue.cancel(a.id)} data-testid="eu-queued-cancel">{t('pg.eu.q.cancel')}</Button>}
              {a.state === 'check' && (
                <div className="eu-queued-two">
                  <Button variant="secondary" className="eu-queued-btn" onClick={() => queue.resend(a.id)} data-testid="eu-queued-resend">{t('pg.eu.q.resend')}</Button>
                  <Button variant="quiet" className="eu-queued-btn" onClick={() => queue.cancel(a.id)} data-testid="eu-queued-drop">{t('pg.eu.q.drop')}</Button>
                </div>
              )}
              {a.state === 'failed' && <Button variant="secondary" className="eu-queued-btn" onClick={() => queue.cancel(a.id)} data-testid="eu-queued-dismiss">{t('pg.eu.q.dismiss')}</Button>}
            </li>
          ))}
        </ul>
      )}
      {notices.map((n) => (
        <p key={n.id} role="status" className="eu-delivered" data-testid="eu-delivered">
          {t(n.type === 'already' ? 'pg.eu.q.already' : 'pg.eu.q.delivered', { what: queuedLabel(t, n.action) })}
        </p>
      ))}
    </section>
  )
}
