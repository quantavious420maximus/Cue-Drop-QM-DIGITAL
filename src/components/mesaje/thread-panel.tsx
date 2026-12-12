'use client'

import { useCallback, useEffect, useState } from 'react'
import { MESSAGE_MAX } from '../../domain/mesaje/types'
import type { ThreadDetail } from '../../domain/mesaje/views'
import { fetchThread, markRead, sendMessageTo, type BoxArg } from '../../lib/mesaje-client'
import { clockLabel } from '../../lib/live-client'
import { Button } from '../ds/button'
import { field } from '../ui/field'
import { dueText, HandoffSteps } from './handoff-steps'
import { MessageText } from './message-text'
import { useT } from '../../lib/i18n/client'
import { tr } from '../../lib/i18n/glossary-control'
import '../control/acum.css'

interface Props {
  id: string
  box?: BoxArg
  /** Moves whenever anything in messaging changed (the control room's poll carries it): the thread is read again. */
  stamp?: number
  onBack?(): void
  /** Something was written or marked read: the lists around should ask again. */
  onChanged?(): void
}

/**
 * One thread: its messages (as text), the handoff it carries, and a box to answer with posts to mention picked from a list. Opening it is the explicit
 * read: it marks the thread read once, for this reader; a poll that brings a new message in does not mark anything.
 */
export function ThreadPanel({ id, box = {}, stamp = 0, onBack, onChanged }: Props) {
  const { t, lang } = useT()
  const [detail, setDetail] = useState<ThreadDetail | null | undefined>(undefined)
  const [text, setText] = useState('')
  const [mentions, setMentions] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const boxKind = box.box ?? null
  const boxId = box.boxId ?? null

  const load = useCallback(async () => setDetail(await fetchThread(id, { box: boxKind, boxId })), [id, boxKind, boxId])
  useEffect(() => {
    let alive = true
    void (async () => {
      const first = await fetchThread(id, { box: boxKind, boxId })
      if (!alive) return
      setDetail(first)
      if (first && first.thread.unread > 0) {
        await markRead(id, { box: boxKind, boxId })
        if (alive) onChanged?.()
      }
    })()
    return () => {
      alive = false
    }
    // opening a thread is the read; a new `id` is a new opening
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, boxKind, boxId])
  // new messages arrive through the control room's poll: show them, but do not mark them read
  useEffect(() => {
    if (stamp === 0) return
    let alive = true
    void fetchThread(id, { box: boxKind, boxId }).then((d) => alive && setDetail(d))
    return () => {
      alive = false
    }
  }, [stamp, id, boxKind, boxId])

  if (detail === undefined) return <div className="org-skeleton" aria-busy="true" />
  if (detail === null) return <p className="text-sm text-ink-3">{t('ctl.msg.threadMissing')}</p>
  const writer = detail.act_as
  const send = async () => {
    if (!writer) return
    setBusy(true)
    setError(null)
    const r = await sendMessageTo({ fromPostId: writer.post_id, text, threadId: id, mentions })
    setBusy(false)
    if (!r.ok) return setError(r.error)
    setText('')
    setMentions([])
    await markRead(id, { box: boxKind, boxId })
    await load()
    onChanged?.()
  }
  const pickable = detail.mentionable.filter((m) => !mentions.includes(m.post_id))
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4" data-testid="thread-panel">
      <div className="mb-head">
        <div className="min-w-0">
          <h3 className="ds-section-title">{detail.thread.subject}</h3>
          <p className="ac-panel-sub">{tr(lang, detail.thread.with)}{detail.thread.object_label ? `, ${tr(lang, detail.thread.object_label)}` : ''}</p>
        </div>
        {onBack && <button type="button" className="shrink-0 text-xs ds-link" onClick={onBack}>{t('ctl.msg.allThreads')}</button>}
      </div>

      {detail.handoff && (
        <section className="mb-handoff" aria-label={t('ctl.msg.handoff')}>
          <p className="font-semibold">{detail.handoff.kind === 'atribuire' ? t('ctl.msg.assignment') : t('ctl.msg.handoff')}: {tr(lang, detail.handoff.status_label)}</p>
          <p className="text-xs text-ink-3">{t('ctl.msg.fromTo', { from: detail.handoff.from.title, to: detail.handoff.to })}, {t('ctl.msg.due', { due: dueText(detail.handoff.due) })}</p>
          {detail.handoff.refuse_reason && <p className="mt-1 text-xs">{t('ctl.msg.refuseReasonIs', { reason: detail.handoff.refuse_reason })}</p>}
          <HandoffSteps row={detail.handoff} onDone={() => void load().then(() => onChanged?.())} />
        </section>
      )}

      <ol className="mb-messages" aria-label={t('ctl.msg.messages')}>
        {detail.messages.map((m) => (
          <li key={m.id} className="mb-msg" data-mine={m.mine ? '' : undefined} data-unread={m.unread ? '' : undefined}>
            <span className="mb-avatar" aria-hidden="true">{m.from.title.trim().charAt(0)}</span>
            <p className="mb-msg-who">
              <span className="truncate"><strong>{m.from.title}</strong>, {m.from.holder} ({m.from.department})</span>
              <span className="shrink-0 tabular-nums">{clockLabel(m.at)}</span>
            </p>
            <div className="mb-bubble">
              <MessageText text={m.text} />
              {m.mentions.length > 0 && <p className="mt-1 text-xs text-ink-3">{t('ctl.msg.mentioned', { list: m.mentions.map((w) => w.title).join(', ') })}</p>}
            </div>
          </li>
        ))}
      </ol>

      {writer ? (
        <div className="mb-compose" data-testid="compose">
          <label className="text-xs text-ink-3" htmlFor={`msg-${id}`}>{t('ctl.msg.writingAs', { title: writer.title })}</label>
          <textarea id={`msg-${id}`} className={field} rows={3} maxLength={MESSAGE_MAX} value={text} onChange={(e) => setText(e.target.value)} placeholder={t('ctl.msg.placeholder')} />
          <div className="flex flex-wrap items-center gap-1.5">
            {mentions.map((m) => (
              <button key={m} type="button" className="mb-mention" onClick={() => setMentions((l) => l.filter((x) => x !== m))} aria-label={t('ctl.msg.unmention', { title: detail.mentionable.find((c) => c.post_id === m)?.title ?? m })}>
                {detail.mentionable.find((c) => c.post_id === m)?.title ?? m} ×
              </button>
            ))}
            {pickable.length > 0 && mentions.length < 10 && (
              <select aria-label={t('ctl.msg.mention')} className="mb-mention" value="" onChange={(e) => e.target.value && setMentions((l) => [...l, e.target.value])}>
                <option value="">{t('ctl.msg.mentionPick')}</option>
                {pickable.map((c) => (
                  <option key={c.post_id} value={c.post_id}>{c.title}, {c.department}</option>
                ))}
              </select>
            )}
            <span className="ml-auto text-xs tabular-nums text-ink-3">{text.length}/{MESSAGE_MAX}</span>
          </div>
          {error && <p role="alert" className="text-xs text-scarlet-ink">{error}</p>}
          <div className="mb-compose-foot">
            {detail.thread.unread > 0 ? <Button variant="secondary" size="sm" onClick={() => void markRead(id, { box: boxKind, boxId }).then(() => load()).then(() => onChanged?.())}>{t('ctl.msg.markRead')}</Button> : <span />}
            <Button disabled={busy || text.trim() === ''} onClick={() => void send()}>{busy ? t('ctl.sending') : t('ctl.send')}</Button>
          </div>
        </div>
      ) : (
        <p className="text-xs text-ink-3">{t('ctl.msg.noPost')}</p>
      )}
    </div>
  )
}
