'use client'

import './eu.css'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { EuView } from '../../domain/teren/eu'
import { NOTE_MAX } from '../../domain/teren/types'
import { checkInAction } from '../../app/eu/actions'
import { beat, EU_POLL_MS, fetchEu, HEARTBEAT_MS } from '../../lib/eu-client'
import { clockLabel } from '../../lib/live-client'
import { Badge } from '../ds/badge'
import { Button } from '../ds/button'
import { Field, Select, Textarea } from '../ds/field'
import { Segmented } from '../ds/segmented'
import { HandoffList } from '../mesaje/handoff-list'
import { Mailbox } from '../mesaje/mailbox'
import { EuMap } from './eu-map'
import { QueueStrip } from './queue-strip'
import { NOT_WALKING_NOW, useEuQueue, type EuQueue } from './use-eu-queue'
import { KIND_KEY, said } from './words'
import { connOk, type Conn } from '../live/connection'
import { StaleSign } from '../live/live-bar'
import { connWords, useConnection, useConnView } from '../live/use-connection'
import { EvacuationBanner } from '../siguranta/evacuation-banner'
import { LangSwitch } from '../lang-switch'
import type { Key, TFn } from '../../lib/i18n'
import { useT } from '../../lib/i18n/client'

type Tab = 'acum' | 'sarcini' | 'mesaje' | 'harta' | 'raport'
const TABS: { id: Tab; label: Key }[] = [
  { id: 'acum', label: 'pg.eu.tab.acum' },
  { id: 'sarcini', label: 'pg.eu.tab.sarcini' },
  { id: 'mesaje', label: 'pg.eu.tab.mesaje' },
  { id: 'harta', label: 'pg.eu.tab.harta' },
  { id: 'raport', label: 'pg.eu.tab.raport' },
]

/** The words the domain sends as ids are said here in the page's language; an id this page does not know keeps the domain's own label. */
const REASON_KEY: Record<string, Key> = { ocupat: 'pg.eu.reason.ocupat', incident: 'pg.eu.reason.incident', pauza: 'pg.eu.reason.pauza', departe: 'pg.eu.reason.departe', alt: 'pg.eu.reason.alt' }
const STATE_KEY: Record<string, Key> = { cerut: 'pg.eu.state.cerut', primit: 'pg.eu.state.primit', refuzat: 'pg.eu.state.refuzat', fara_raspuns: 'pg.eu.state.fara_raspuns', pe_drum: 'pg.eu.state.pe_drum', ajuns: 'pg.eu.state.ajuns', incheiat: 'pg.eu.state.incheiat' }

/** „07:00 până la 15:00” from the domain, in the page's language. */
const hoursText = (t: TFn, hours: string): string => {
  const m = hours.match(/^(\d{2}:\d{2}) până la (\d{2}:\d{2})$/)
  return m ? t('pg.eu.shift.hours', { from: m[1], to: m[2] }) : hours
}

/** Seconds left until an instant, never below zero. */
function useLeft(iso: string | null): number | null {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!iso) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [iso])
  return iso ? Math.max(0, Math.ceil((Date.parse(iso) - now) / 1000)) : null
}

function Ask({ ask, reasons, queue, onDone }: { ask: NonNullable<EuView['now']['ask']>; reasons: EuView['refusal_reasons']; queue: EuQueue; onDone(): void }) {
  const [no, setNo] = useState(false)
  const [reason, setReason] = useState<string | null>(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const left = useLeft(ask.expires_at)
  const { t } = useT()
  // an answer kept on the phone has not arrived: the card says so and offers nothing else until it is sent or cancelled
  const pending = queue.items.some((a) => a.key === `answer:${ask.id}`)
  const run = async (input: Parameters<EuQueue['submit']>[0]) => {
    setBusy(true)
    const r = await queue.submit(input)
    setBusy(false)
    setError(r.type === 'refused' ? r.error : r.type === 'full' ? t('pg.eu.q.full') : null)
    if (r.type === 'delivered' || r.type === 'already') onDone()
  }
  return (
    <section className="ds-card eu-hero" data-kind="cerere" aria-label={t('pg.eu.ask.aria')} data-testid="eu-ask">
      <Badge tone="brand" className="w-fit">{t('pg.eu.ask.badge')}</Badge>
      <p className="eu-big">{t('pg.eu.goTo', { place: ask.place })}</p>
      <p className="ds-body">{t('pg.eu.ask.body', { by: ask.by, from: ask.from, s: ask.walk_seconds })}{left !== null ? ` ${t('pg.eu.ask.answerIn', { s: left })}` : ''}</p>
      {pending ? (
        <p role="status" className="eu-pending" data-testid="eu-ask-pending">{t('pg.eu.q.pendingAnswer')}</p>
      ) : !no ? (
        <div className="eu-actions eu-dock">
          <Button size="lg" className="eu-btn-big" disabled={busy} onClick={() => void run({ kind: 'accept', vars: { id: ask.id }, place: ask.place })} data-testid="eu-accept">{t('pg.eu.ask.accept')}</Button>
          <Button size="lg" variant="secondary" className="eu-btn-big" disabled={busy} onClick={() => setNo(true)} data-testid="eu-decline">{t('pg.eu.ask.decline')}</Button>
        </div>
      ) : (
        <div className="grid gap-3">
          <p className="ds-title">{t('pg.eu.ask.why')}</p>
          <div className="eu-reasons" role="group" aria-label={t('pg.eu.ask.reason')}>
            {reasons.map((r) => (
              <button key={r.id} type="button" className="eu-reason" aria-pressed={reason === r.id} onClick={() => setReason(r.id)} data-testid={`reason-${r.id}`}>{said(t, REASON_KEY, r.id, r.label)}</button>
            ))}
          </div>
          <Field label={t('pg.eu.ask.more')}>
            <Textarea rows={2} maxLength={140} value={text} onChange={(e) => setText(e.target.value)} />
          </Field>
          <div className="eu-actions eu-dock">
            <Button size="lg" className="eu-btn-big" disabled={busy || !reason} onClick={() => void run({ kind: 'refuse', vars: { id: ask.id, reason: reason ?? '', text }, place: ask.place, detail: reason })} data-testid="eu-send-refusal">{t('pg.eu.ask.sendRefusal')}</Button>
            <Button size="lg" variant="quiet" className="eu-btn-big" disabled={busy} onClick={() => setNo(false)}>{t('pg.eu.back')}</Button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="text-scarlet-ink text-sm">{error}</p>}
    </section>
  )
}

function NowTab({ v, queue, refresh, openTasks }: { v: EuView; queue: EuQueue; refresh(): void; openTasks(): void }) {
  const { t } = useT()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const checkIn = async () => {
    setBusy(true)
    try {
      // a check-in carries the time it is given at: it is never kept for later, it is given again by hand
      const r = await checkInAction()
      setMsg(r.ok ? t('pg.eu.checkedAt', { place: r.place ?? '' }) : r.error)
    } catch {
      setMsg(t('pg.eu.checkin.offline'))
    }
    setBusy(false)
    refresh()
  }
  const n = v.now
  const there = async () => {
    if (!n.going) return
    setBusy(true)
    const r = await queue.submit({ kind: 'arrive', vars: { id: n.going.id }, place: n.going.place })
    setBusy(false)
    setMsg(r.type === 'refused' ? (r.error === NOT_WALKING_NOW ? t('pg.eu.q.notWalking') : r.error) : r.type === 'full' ? t('pg.eu.q.full') : null)
    refresh()
  }
  const arriving = n.going ? queue.items.some((a) => a.key === `arrive:${n.going?.id}`) : false
  const incoming = v.handoffs.filter((h) => h.direction === 'incoming')
  const nextTask = incoming[0] ? { title: incoming[0].subject, detail: incoming[0].status_label } : v.tasks[0] ? { title: v.tasks[0].title, detail: v.tasks[0].detail } : null
  const taskCount = v.tasks.length + incoming.length
  return (
    <>
      {n.kind === 'cerere' && n.ask && <Ask ask={n.ask} reasons={v.refusal_reasons} queue={queue} onDone={refresh} />}
      {n.kind === 'drum' && n.going && (
        <section className="ds-card eu-hero" data-kind="drum" aria-label={t('pg.eu.going.aria')} data-testid="eu-going">
          <Badge tone="brand" className="w-fit">{said(t, STATE_KEY, n.going.state, n.going.state_label)}</Badge>
          <p className="eu-big">{t('pg.eu.goTo', { place: n.going.place })}</p>
          <p className="ds-body">{t('pg.eu.going.body')}</p>
          {arriving ? (
            <p role="status" className="eu-pending" data-testid="eu-arrive-pending">{t('pg.eu.q.pendingArrive')}</p>
          ) : (
            <div className="eu-dock"><Button size="lg" className="eu-btn-big" disabled={busy} onClick={() => void there()} data-testid="eu-arrived">{t('pg.eu.going.arrived')}</Button></div>
          )}
        </section>
      )}
      {n.kind === 'ajuns' && n.going && (
        <section className="ds-card eu-hero" data-kind="ajuns" aria-label={t('pg.eu.there.aria')} data-testid="eu-there">
          <Badge tone="ok" className="w-fit">{t('pg.eu.state.ajuns')}</Badge>
          <p className="eu-big">{t('pg.eu.there.title', { place: n.going.place })}</p>
          <p className="ds-body">{t('pg.eu.there.body')}</p>
        </section>
      )}
      {n.kind === 'liber' && (
        <section className="eu-hero" data-kind="liber" aria-label={t('pg.eu.free.aria')} data-testid="eu-free">
          <span className="eu-free-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" focusable="false"><path d="m5 12.500 4.500 4.500L19 7.500" /></svg>
          </span>
          <p className="ds-title">{t('pg.eu.free.title')}</p>
          <p className="ds-body">{t('pg.eu.free.body')}</p>
        </section>
      )}
      {nextTask && (
        <button type="button" className="eu-next" onClick={openTasks} data-testid="eu-next-task">
          <span className="ds-subtitle">{t('pg.eu.next')}</span>
          <span className="ds-title truncate">{nextTask.title}</span>
          <span className="ds-body truncate">{nextTask.detail}</span>
          <span className="eu-next-all">{t('pg.eu.next.all', { n: taskCount })}</span>
        </button>
      )}
      <section className="ds-card eu-card" aria-label={t('pg.eu.shift.aria')}>
        <div className="flex items-center justify-between gap-2">
          <p className="ds-title">{v.shift.code === 'birou' ? t('pg.eu.shift.office') : t('pg.eu.shift', { code: v.shift.code })}</p>
          <Badge tone={v.shift.on_duty ? 'ok' : 'neutral'}>{t(v.shift.on_duty ? 'pg.eu.shift.on' : 'pg.eu.shift.off')}</Badge>
        </div>
        <p className="ds-body">{t('pg.eu.shift.place', { hours: hoursText(t, v.shift.hours), place: v.place?.name ?? t('pg.eu.shift.unknown') })}</p>
        {v.can_checkin ? (
          <Button size="lg" variant={v.checked_in_at ? 'secondary' : 'primary'} className="eu-btn-big" disabled={busy} onClick={() => void checkIn()} data-testid="eu-checkin">
            {v.checked_in_at ? t('pg.eu.checkin.again', { t: clockLabel(v.checked_in_at) }) : t('pg.eu.checkin')}
          </Button>
        ) : (
          <p className="ds-body">{t('pg.eu.checkin.none')}</p>
        )}
        {msg && <p role="status" className="ds-body">{msg}</p>}
      </section>
    </>
  )
}

function TasksTab({ v, refresh, openThread }: { v: EuView; refresh(): void; openThread(id: string): void }) {
  const { t } = useT()
  return (
    <>
      {v.handoffs.length > 0 && <div className="-mx-3"><HandoffList rows={v.handoffs} onOpenThread={openThread} onDone={refresh} /></div>}
      <section className="ds-card eu-card" aria-label={t('pg.eu.tasks')}>
        <p className="ds-title">{t('pg.eu.tasks')}</p>
        {v.tasks.length === 0 && v.handoffs.length === 0 && <p className="ds-body">{t('pg.eu.tasks.none')}</p>}
        {v.tasks.length === 0 && v.handoffs.length > 0 && <p className="ds-body">{t('pg.eu.tasks.noOther')}</p>}
        <ul className="grid gap-2">
          {v.tasks.map((task) => (
            <li key={task.id} className="rounded-ctl border border-edge bg-canvas px-3 py-2">
              <p className="ds-title">{task.title}</p>
              <p className="ds-body">{task.detail}{task.when ? ` · ${t('pg.eu.tasks.due', { t: task.when.slice(11, 16) })}` : ''}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}

const SEVERITY = [
  { id: '1', label: 'pg.eu.sev.1' },
  { id: '2', label: 'pg.eu.sev.2' },
  { id: '3', label: 'pg.eu.sev.3' },
] as const

function ReportTab({ v, queue, refresh }: { v: EuView; queue: EuQueue; refresh(): void }) {
  const { t } = useT()
  const [kind, setKind] = useState<string | null>(null)
  const [place, setPlace] = useState(v.report.default_place ?? '')
  const [severity, setSeverity] = useState<'1' | '2' | '3'>('2')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const help = kind === 'ajutor'
  const send = async () => {
    if (!kind) return
    setBusy(true)
    const placeName = v.report.places.find((p) => p.id === place)?.name ?? v.place?.name ?? ''
    const r = await queue.submit({ kind: 'report', vars: { kind, placeId: place || null, severity: help ? 3 : Number(severity), note }, place: placeName, detail: kind })
    setBusy(false)
    if (r.type === 'delivered') {
      // a repeat that the server folded into its own first arrival is one report, not a confirmation of somebody else's
      setMsg({ ok: true, text: t(r.data?.merged ? (r.repeat ? 'pg.eu.q.reportArrived' : 'pg.eu.rep.merged') : help ? 'pg.eu.rep.help' : 'pg.eu.rep.sent') })
      setKind(null)
      setNote('')
      refresh()
    } else if (r.type === 'queued') {
      // kept on the phone and listed at the top of the page: said as not arrived, never as sent
      setMsg({ ok: true, text: t('pg.eu.q.queued') })
      setKind(null)
      setNote('')
    } else setMsg({ ok: false, text: r.type === 'full' ? t('pg.eu.q.full') : r.type === 'refused' && r.error ? r.error : t('pg.eu.rep.failed') })
  }
  return (
    <>
      <section aria-label={t('pg.eu.rep.aria')} className="grid gap-3">
        <p className="ds-title">{t('pg.eu.rep.what')}</p>
        <div className="eu-kinds">
          {v.report.kinds.map((k) => (
            <button key={k.id} type="button" className="eu-kind" aria-pressed={kind === k.id} data-urgent={k.id === 'ajutor' ? 'true' : undefined} onClick={() => { setKind(k.id); setMsg(null) }} data-testid={`kind-${k.id}`}>{said(t, KIND_KEY, k.id, k.label)}</button>
          ))}
        </div>
      </section>
      {kind && (
        <section className="ds-card eu-card" aria-label={t('pg.eu.rep.details')}>
          <Field label={t('pg.eu.rep.where')}>
            <Select value={place} onChange={(e) => setPlace(e.target.value)} data-testid="report-place">
              {v.report.places.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </Select>
          </Field>
          {help ? (
            <p className="ds-body">{t('pg.eu.rep.helpNote')}</p>
          ) : (
            <div className="grid gap-1">
              <span className="ds-subtitle">{t('pg.eu.rep.howBad')}</span>
              <Segmented<'1' | '2' | '3'> label={t('pg.eu.rep.severity')} value={severity} options={SEVERITY.map((s) => ({ id: s.id, label: t(s.label) }))} onChange={setSeverity} />
            </div>
          )}
          <details className="eu-more">
            <summary data-testid="report-add-note">{t('pg.eu.rep.addNote')}</summary>
            <Field label={t('pg.eu.rep.note', { n: note.length, max: NOTE_MAX })}>
              <Textarea rows={3} maxLength={NOTE_MAX} value={note} onChange={(e) => setNote(e.target.value)} data-testid="report-note" />
            </Field>
          </details>
          <Button size="lg" variant={help ? 'destructive' : 'primary'} className="eu-btn-big" disabled={busy} onClick={() => void send()} data-testid="report-send">{t(help ? 'pg.eu.rep.askHelp' : 'pg.eu.rep.send')}</Button>
        </section>
      )}
      {msg && <p role={msg.ok ? 'status' : 'alert'} className={msg.ok ? 'ds-body' : 'text-scarlet-ink text-sm'} data-testid="report-msg">{msg.text}</p>}
    </>
  )
}

/** The connection in words, in the header: how old what the page shows is. A screen reader hears the changes of state, not the seconds. */
function EuConn({ conn }: { conn: Conn }) {
  const { t } = useT()
  const view = useConnView(conn)
  const ok = connOk(view.state)
  const stale = view.state === 'stale'
  return (
    <span className="eu-chip" data-state={view.state} data-testid="eu-conn" title={stale ? t('conn.stale.title') : undefined}>
      {stale ? <StaleSign className="eu-chip-sign" /> : <span className="ds-dot" data-tone={ok ? 'ok' : undefined} aria-hidden="true" />}
      <span className="sr-only" aria-live="polite">{stale ? t('conn.say.stale') : ok ? t('conn.say.ok') : t('conn.say.reconnecting')}</span>
      <span className="eu-chip-text">{connWords(t, view)}</span>
    </span>
  )
}

/**
 * The phone page of a post: five sections, a bar of tabs at the bottom (the thumb's place), the one thing asked of me as a large card. It
 * asks one read every few seconds and tells the server it is open with an explicit beat every 30 s: that beat is what makes its answers real.
 */
export function EuApp({ initial }: { initial: EuView }) {
  const { t } = useT()
  const [v, setV] = useState(initial)
  const [tab, setTab] = useState<Tab>('acum')
  const { conn, mark } = useConnection()
  const [thread, setThread] = useState<string | null>(null)
  const kick = useRef<() => void>(() => undefined)
  const refresh = useCallback(() => kick.current(), [])
  const queue = useEuQueue(v.post.id, refresh)
  const flushQueue = useRef(queue.flush)
  useEffect(() => {
    flushQueue.current = queue.flush
  }, [queue.flush])

  useEffect(() => {
    let stopped = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const poll = async () => {
      if (stopped) return
      if (!document.hidden) {
        const next = await fetchEu()
        if (stopped) return
        if (next) setV(next)
        mark(next !== null)
        // a read that came back is the proof the signal works: what waits on the phone is tried now
        if (next) flushQueue.current()
      }
      timer = setTimeout(poll, EU_POLL_MS)
    }
    kick.current = () => {
      if (timer) clearTimeout(timer)
      void poll()
    }
    // the first read goes at once: until it answers the header says „se conectează…”, never an age it does not know
    void poll()
    return () => {
      stopped = true
      if (timer) clearTimeout(timer)
    }
  }, [mark])

  // the heartbeat: at once, then every 30 s while the page is open and visible
  useEffect(() => {
    const send = () => {
      if (!document.hidden) void beat()
    }
    send()
    const t = setInterval(send, HEARTBEAT_MS)
    document.addEventListener('visibilitychange', send)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', send)
    }
  }, [])

  const open = (id: string) => {
    setThread(id)
    setTab('mesaje')
  }
  const unread = v.messaging.unread
  const badge = (id: Tab): number => (id === 'mesaje' ? unread : id === 'acum' && v.now.kind === 'cerere' ? 1 : id === 'sarcini' ? v.handoffs.filter((h) => h.direction === 'incoming').length : 0)
  return (
    <div className="eu" data-testid="eu-page">
      <header className="eu-head">
        <div className="min-w-0">
          <h1 className="ds-title truncate">{v.post.title}</h1>
          <p className="ds-body truncate">{v.post.holder} · {v.post.department}</p>
          {v.has_accreditation && (
            <p className="ds-body">
              <Link className="ds-link" href="/eu/acreditare" data-testid="eu-accreditation-link">
                {t('acr.me.link')}
              </Link>
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <LangSwitch />
        </div>
        {/* on a row of its own, so the words of the connection never squeeze the name of the post */}
        <div className="eu-chip-row"><EuConn conn={conn} /></div>
      </header>
      {v.evacuation && <EvacuationBanner className="evac-wall" zone={v.evacuation.zone} exercise={v.evacuation.exercise} minutes={v.evacuation.minutes} />}
      <div className="eu-body">
        <QueueStrip queue={queue} />
        {v.evacuation && tab === 'acum' && (
          <section className="ds-card eu-hero" data-kind="evacuare" aria-label={t('pg.eu.evac.aria')} data-testid="eu-evac">
            <Badge tone="scarlet" className="w-fit">{t(v.evacuation.exercise ? 'pg.eu.evac.drill' : 'pg.eu.evac.real')}</Badge>
            <p className="eu-big">{v.evacuation.instruction.headline}</p>
            <p className="ds-body">{v.evacuation.instruction.text}</p>
            <p className="ds-body">{t('pg.eu.evac.demo')}</p>
          </section>
        )}
        {tab === 'acum' && <NowTab v={v} queue={queue} refresh={refresh} openTasks={() => setTab('sarcini')} />}
        {tab === 'sarcini' && <TasksTab v={v} refresh={refresh} openThread={open} />}
        {tab === 'mesaje' && <Mailbox key={thread ?? 'x'} box={{ box: 'post', boxId: v.post.id }} label={t('pg.eu.mailbox')} />}
        {tab === 'harta' && (
          <section className="grid gap-3" aria-label={t('pg.eu.map.aria')}>
            <EuMap map={v.map} />
            <p className="ds-body">{v.now.ask || v.now.going ? t('pg.eu.map.route', { place: v.now.ask?.place ?? v.now.going?.place ?? '' }) : t('pg.eu.map.idle')}</p>
          </section>
        )}
        {tab === 'raport' && <ReportTab v={v} queue={queue} refresh={refresh} />}
      </div>
      <nav className="eu-tabs" aria-label={t('pg.eu.sections')}>
        {TABS.map((item) => (
          <button key={item.id} type="button" className="eu-tab" aria-current={tab === item.id ? 'page' : undefined} onClick={() => setTab(item.id)} data-testid={`tab-${item.id}`}>
            {t(item.label)}
            {badge(item.id) > 0 && <span className="eu-tab-dot" aria-label={t('pg.eu.newCount', { n: badge(item.id) })}>{badge(item.id)}</span>}
          </button>
        ))}
      </nav>
    </div>
  )
}
