'use client'

import { useState } from 'react'
import { MESSAGE_MAX } from '../../domain/mesaje/types'
import type { ChainPerson, IssueCard } from '../../domain/control/view'
import { assignTo, handOver, sendMessageTo } from '../../lib/mesaje-client'
import { Button } from '../ui/button'
import { field } from '../ui/field'
import { useT } from '../../lib/i18n/client'
import { tr } from '../../lib/i18n/glossary-control'

const TERMS = [
  { label: 'ctl.msg.term30', minutes: 30 },
  { label: 'ctl.msg.term60', minutes: 60 },
  { label: 'ctl.msg.term120', minutes: 120 },
  { label: 'ctl.msg.term240', minutes: 240 },
] as const

/** Everybody in the issue's chain, once, for the picks: the one who answers first, the ones to coordinate with, the one who decides, the ones informed. */
export function chainPeople(card: IssueCard): ChainPerson[] {
  const c = card.chain
  const list = [c.first_responder, ...c.coordinates_with, c.decides, c.noticed_by, ...c.informed].filter((p): p is ChainPerson => p !== null)
  return list.filter((p, i) => list.findIndex((q) => q.post_id === p.post_id) === i)
}

/**
 * From the card of an issue: „Scrie-i celui care răspunde” and „Predă către…”. The people to write to or hand to come from the chain the card
 * already shows (who talks to whom), so nobody types a name. The server checks again that the session may write about this issue.
 */
export function IssueMessaging({ card, writer, onSent }: { card: IssueCard; writer: string | null; onSent(): void }) {
  const { t } = useT()
  const [mode, setMode] = useState<'write' | 'hand' | null>(null)
  const [done, setDone] = useState<string | null>(null)
  if (!writer || card.progress?.stage === 'rezolvat') return null
  const people = chainPeople(card).filter((p) => p.post_id !== writer)
  const responder = card.chain.first_responder && card.chain.first_responder.post_id !== writer ? card.chain.first_responder : (people[0] ?? null)
  if (people.length === 0) return null
  const sent = (what: string) => {
    setMode(null)
    setDone(what)
    onSent()
  }
  return (
    <div className="mt-2 border-t border-edge pt-2" data-testid="issue-messaging">
      <div className="flex flex-wrap gap-1.5">
        {responder && <Button variant="ghost" className="!px-3 !py-1 text-xs" onClick={() => { setDone(null); setMode(mode === 'write' ? null : 'write') }}>{t('ctl.msg.writeResponder')}</Button>}
        <Button variant="ghost" className="!px-3 !py-1 text-xs" onClick={() => { setDone(null); setMode(mode === 'hand' ? null : 'hand') }}>{t('ctl.msg.handTo')}</Button>
      </div>
      {done && <p role="status" className="mt-1 text-xs text-ok-ink">{done}</p>}
      {mode === 'write' && responder && <WriteForm card={card} writer={writer} to={responder} onSent={() => sent(t('ctl.msg.sentTo', { who: responder.title }))} onCancel={() => setMode(null)} />}
      {mode === 'hand' && <HandForm card={card} writer={writer} people={people} onSent={(to) => sent(t('ctl.msg.handedTo', { who: to }))} onCancel={() => setMode(null)} />}
    </div>
  )
}

function WriteForm({ card, writer, to, onSent, onCancel }: { card: IssueCard; writer: string; to: ChainPerson; onSent(): void; onCancel(): void }) {
  const { t } = useT()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const send = async () => {
    setBusy(true)
    setError(null)
    const r = await sendMessageTo({ fromPostId: writer, toPostId: to.post_id, text, object: { kind: 'problema', id: card.key }, subject: card.headline })
    setBusy(false)
    if (r.ok) onSent()
    else setError(r.error)
  }
  return (
    <div className="mt-2 grid gap-1.5">
      <label className="text-xs text-ink-3" htmlFor={`w-${card.key}`}>{t('ctl.msg.toPerson', { title: to.title, holder: to.holder })}</label>
      <textarea id={`w-${card.key}`} className={field} rows={3} maxLength={MESSAGE_MAX} value={text} onChange={(e) => setText(e.target.value)} placeholder={t('ctl.msg.placeholder')} />
      {error && <p role="alert" className="text-xs text-scarlet-ink">{error}</p>}
      <div className="flex gap-1.5">
        <Button className="!px-3 !py-1 text-xs" disabled={busy || text.trim() === ''} onClick={() => void send()}>{busy ? t('ctl.sending') : t('ctl.send')}</Button>
        <Button variant="ghost" className="!px-3 !py-1 text-xs" onClick={onCancel}>{t('ctl.msg.cancel')}</Button>
      </div>
    </div>
  )
}

function HandForm({ card, writer, people, onSent, onCancel }: { card: IssueCard; writer: string; people: ChainPerson[]; onSent(to: string): void; onCancel(): void }) {
  const { t, lang } = useT()
  const [to, setTo] = useState(people.find((p) => p.department_id)?.post_id ?? people[0].post_id)
  const [toPost, setToPost] = useState(false)
  const [subject, setSubject] = useState(tr(lang, card.headline).slice(0, 140))
  const [detail, setDetail] = useState('')
  const [term, setTerm] = useState(60)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const person = people.find((p) => p.post_id === to) ?? people[0]
  const send = async () => {
    setBusy(true)
    setError(null)
    const due = new Date(Date.now() + term * 60_000).toISOString()
    const base = { fromPostId: writer, subject, detail, due, object: { kind: 'problema', id: card.key } }
    const r = toPost || !person.department_id ? await assignTo({ ...base, toPostId: person.post_id }) : await handOver({ ...base, toDepartmentId: person.department_id })
    setBusy(false)
    if (r.ok) onSent(toPost || !person.department_id ? person.title : person.department)
    else setError(r.error)
  }
  return (
    <div className="mt-2 grid gap-1.5">
      <label className="grid gap-1 text-xs text-ink-3">
        {t('ctl.msg.to')}
        <select className={field} value={to} onChange={(e) => setTo(e.target.value)}>
          {people.map((p) => (
            <option key={p.post_id} value={p.post_id}>{p.title}, {p.department}</option>
          ))}
        </select>
      </label>
      {person.department_id && (
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={toPost} onChange={(e) => setToPost(e.target.checked)} />
          {t('ctl.msg.assignPost', { title: person.title })}
        </label>
      )}
      <label className="grid gap-1 text-xs text-ink-3">
        {t('ctl.msg.what')}
        <input className={field} maxLength={140} value={subject} onChange={(e) => setSubject(e.target.value)} />
      </label>
      <label className="grid gap-1 text-xs text-ink-3">
        {t('ctl.msg.detail')}
        <textarea className={field} rows={2} maxLength={MESSAGE_MAX} value={detail} onChange={(e) => setDetail(e.target.value)} />
      </label>
      <label className="grid gap-1 text-xs text-ink-3">
        {t('ctl.msg.term')}
        <select className={field} value={term} onChange={(e) => setTerm(Number(e.target.value))}>
          {TERMS.map((x) => (
            <option key={x.minutes} value={x.minutes}>{t(x.label)}</option>
          ))}
        </select>
      </label>
      {error && <p role="alert" className="text-xs text-scarlet-ink">{error}</p>}
      <div className="flex gap-1.5">
        <Button className="!px-3 !py-1 text-xs" disabled={busy || subject.trim() === ''} onClick={() => void send()}>{busy ? t('ctl.sending') : t('ctl.msg.hand')}</Button>
        <Button variant="ghost" className="!px-3 !py-1 text-xs" onClick={onCancel}>{t('ctl.msg.cancel')}</Button>
      </div>
    </div>
  )
}
