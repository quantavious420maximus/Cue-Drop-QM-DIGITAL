'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { MESSAGE_MAX } from '../../domain/mesaje/types'
import type { MessagingView, ThreadRow } from '../../domain/mesaje/views'
import { clockLabel } from '../../lib/live-client'
import { fetchTargets, fetchThreads, markEverythingRead, sendMessageTo } from '../../lib/mesaje-client'
import { rightMaxWidth } from '../control/right-panel'
import { Button } from '../ui/button'
import { field } from '../ui/field'
import { ThreadPanel } from './thread-panel'
import { useT } from '../../lib/i18n/client'
import { tr } from '../../lib/i18n/glossary-control'

/** The button in the header of the control room: the unread count, and the drawer it opens. The count comes from the poll the room already makes. */
export function MessageButton({ unread, open, onToggle }: { unread: number; open: boolean; onToggle(): void }) {
  const { t } = useT()
  return (
    <button type="button" onClick={onToggle} aria-expanded={open} className="ds-btn" data-variant="secondary" data-size="sm" data-testid="messages-button">
      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-4 3.500V16H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      {t('ctl.msg.title')}{' '}
      <span className={`tabular-nums ${unread > 0 ? 'rounded-full bg-brand px-1.5 text-on-brand' : 'text-ink-3'}`} data-testid="unread-count">{unread}</span>
    </button>
  )
}

/** A new thread to a department: pick the department, write, send. Plain text, at most 2000 characters. */
function NewMessage({ writer, onSent }: { writer: string; onSent(id: string | undefined): void }) {
  const { t } = useT()
  const [targets, setTargets] = useState<{ id: string; name: string }[]>([])
  const [to, setTo] = useState('')
  const [subject, setSubject] = useState('')
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    void fetchTargets().then((got) => alive && setTargets(got))
    return () => {
      alive = false
    }
  }, [])
  const send = async () => {
    setBusy(true)
    setError(null)
    const r = await sendMessageTo({ fromPostId: writer, text, toDepartmentId: to, subject: subject.trim() || null })
    setBusy(false)
    if (!r.ok) return setError(r.error)
    onSent(r.thread_id)
  }
  return (
    <div className="grid gap-2" data-testid="new-message">
      <label className="grid gap-1 text-xs text-ink-3">
        {t('ctl.msg.toDept')}
        <select className={field} value={to} onChange={(e) => setTo(e.target.value)}>
          <option value="">{t('ctl.msg.choose')}</option>
          {targets.map((x) => (
            <option key={x.id} value={x.id}>{x.name}</option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 text-xs text-ink-3">
        {t('ctl.msg.subject')}
        <input className={field} maxLength={140} value={subject} onChange={(e) => setSubject(e.target.value)} />
      </label>
      <label className="grid gap-1 text-xs text-ink-3">
        {t('ctl.msg.message')}
        <textarea className={field} rows={4} maxLength={MESSAGE_MAX} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      {error && <p role="alert" className="text-xs text-scarlet-ink">{error}</p>}
      <Button className="!py-1" disabled={busy || to === '' || text.trim() === ''} onClick={() => void send()}>{busy ? t('ctl.sending') : t('ctl.send')}</Button>
    </div>
  )
}

/**
 * The drawer of messages in Event Control: the threads the session may read, a thread open, or a new message. It reads again when the stamp of the
 * poll moves; it never marks anything read by itself, only when a thread is opened or „toate citite” is pressed.
 */
export function MessageDrawer({ messaging, openId, onOpen, onClose, onChanged, onCover, leftCoverPx = 0 }: { messaging: MessagingView; /** The thread that is open, or null for the list. */ openId: string | null; onOpen(id: string | null): void; onClose(): void; onChanged(): void; /** Pixels of the map this drawer covers on the right, for the camera. */ onCover(px: number): void; /** Pixels the drawer of the zone or place covers on the left: this one stays clear of it. */ leftCoverPx?: number }) {
  const { t, lang } = useT()
  const box = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const measure = () => onCover(Math.round(el.getBoundingClientRect().width) + 24)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => {
      ro.disconnect()
      onCover(0)
    }
  }, [onCover])
  const [threads, setThreads] = useState<ThreadRow[] | null | undefined>(undefined)
  const [composing, setComposing] = useState(false)
  const load = useCallback(async () => setThreads(await fetchThreads()), [])
  useEffect(() => {
    let alive = true
    void fetchThreads().then((got) => alive && setThreads(got))
    return () => {
      alive = false
    }
  }, [messaging.stamp, messaging.unread])
  const changed = () => {
    void load()
    onChanged()
  }
  const writer = messaging.act_as
  return (
    // it stops above QM's button and the map's own, which stay in reach; and it stays clear of the drawer of the zone or place on the left
    <aside ref={box} style={{ maxWidth: rightMaxWidth(leftCoverPx), top: 'calc(3.5rem + var(--ov-top, 0px))', right: 'calc(0.75rem + var(--ov-right, 0px))', bottom: 'calc(7.6rem + var(--ov-bottom, 0px))' }} className="ds-sheet absolute z-30 flex w-[min(26rem,92%)] flex-col overflow-hidden" data-from="right" aria-label={t('ctl.msg.title')} data-testid="message-drawer">
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
        <h2 className="ds-title text-headline">{t('ctl.msg.title')}{writer ? <span className="font-normal text-ink-3"> · {t('ctl.msg.as', { title: writer.title })}</span> : null}</h2>
        <button type="button" className="ds-icon-btn" aria-label={t('ctl.msg.close')} onClick={onClose}><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg></button>
      </div>
      <div className="grid flex-1 content-start gap-3 overflow-y-auto px-4 py-3">
        {openId ? (
          <ThreadPanel id={openId} stamp={messaging.stamp} onBack={() => onOpen(null)} onChanged={changed} />
        ) : composing && writer ? (
          <>
            <button type="button" className="justify-self-start text-xs ds-link" onClick={() => setComposing(false)}>{t('ctl.msg.allThreads')}</button>
            <NewMessage
              writer={writer.post_id}
              onSent={(id) => {
                setComposing(false)
                onOpen(id ?? null)
                changed()
              }}
            />
          </>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              {writer && <Button className="!py-1" onClick={() => setComposing(true)}>{t('ctl.msg.new')}</Button>}
              {messaging.unread > 0 && <Button variant="ghost" className="!py-1" onClick={() => void markEverythingRead().then(changed)}>{t('ctl.msg.markAll')}</Button>}
            </div>
            {threads === undefined && <div className="org-skeleton" aria-busy="true" />}
            {threads === null && <p className="text-sm text-ink-3">{t('ctl.msg.readFailed')}</p>}
            {threads && threads.length === 0 && <p className="text-sm text-ink-3">{t('ctl.msg.noThreads')}</p>}
            {threads && threads.length > 0 && (
              <ul className="grid gap-1.5" aria-label={t('ctl.msg.threads')}>
                {threads.map((th) => (
                  <li key={th.id}>
                    <button type="button" className="ds-row w-full border border-edge bg-surface text-left hover:border-brand" onClick={() => onOpen(th.id)} data-unread={th.unread}>
                      <p className="flex items-baseline justify-between gap-2">
                        <span className={`ds-title truncate ${th.unread > 0 ? '' : '!font-medium'}`}>{th.subject}</span>
                        {th.unread > 0 && <span className="shrink-0 rounded-full bg-brand px-1.5 text-xs text-on-brand">{th.unread}</span>}
                      </p>
                      <p className="ds-subtitle truncate">{tr(lang, th.with)}{th.handoff_status ? `, ${t('ctl.msg.handoffStatus', { s: tr(lang, th.handoff_status).toLowerCase() })}` : ''} · {clockLabel(th.last_at)}</p>
                      <p className="ds-body truncate">{th.preview}</p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </aside>
  )
}
