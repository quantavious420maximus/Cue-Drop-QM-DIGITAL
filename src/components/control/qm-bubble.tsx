'use client'

import './qm.css'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { useQm, type Exchange, type QmState, type QmTime } from './use-qm'
import { lifecycleOf, pendingExpiry, rowsOf, type Lifecycle } from './qm-lifecycle'
import type { DispatchRow } from '../../domain/teren/dispatch'
import { useTourStep } from '../tour/tour-store'
import { useT } from '../../lib/i18n/client'
import { translate, type Key } from '../../lib/i18n'
import { tr } from '../../lib/i18n/glossary-control'
import type { LiveEvent } from '../../domain/live/types'
import { LIVE_BROWSER_EVENT } from '../../lib/live-client'
import { useIsStage } from '../prezentare/stage-store'

/** What can be asked with one press: the five questions that always work on the stage (sent as typed, in the language of the screen). */
export const QUICK_KEYS = ['qm.quick.1', 'qm.quick.2', 'qm.quick.3', 'qm.quick.4', 'qm.quick.5'] as const satisfies readonly Key[]
export const QUICK_QUESTIONS = QUICK_KEYS.map((k) => translate('ro', k))

const STATE_KEY: Record<QmState, Key> = { idle: 'qm.state.idle', listening: 'qm.state.listening', thinking: 'qm.state.thinking', speaking: 'qm.state.speaking' }
const isTyping = (t: EventTarget | null): boolean => {
  const el = t as HTMLElement | null
  return !!el && (['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'].includes(el.tagName) || el.isContentEditable)
}

export interface QmBubbleProps {
  docked?: boolean
  /** The map selects what QM named, so the answer and the map agree. */
  onFocus(id: string): void
  /** Pixels of the map the open panel covers (0 when closed): the camera frames what it shows in the rest. */
  onCover(px: number): void
  /** Whether the panel is open. The room decides: only one surface at a time is open on the right of the map. */
  open: boolean
  onOpenChange(open: boolean): void
  /** The time cursor: QM is told where it is, and moves it when it is asked to show another hour. */
  time?: QmTime
  /** The camera QM is talking about (null when none): the map draws its cone. */
  onCamera?(camera: { id: string; x: number; z: number; direction: number; fov: number; range: number } | null): void
  /** The markers of the simulated cameras were switched on or off. */
  onCameraMarks?(on: boolean): void
  /** The requests the room sees now: the state line of an order reads the rows of the requests that order made. */
  dispatches?: readonly DispatchRow[]
  /** The issue or the incident a request went for is closed (the room knows, from its own view). */
  resolved?(row: DispatchRow): boolean
  /** The pages of decisions are open to this session: the state line links the decision. */
  links?: boolean
  /** An order was carried out: the room reads its view again, so the rows are there at once. */
  onActed?(): void
}

const NO_ROWS: readonly DispatchRow[] = []
const NO_KNOWN: Readonly<Record<string, DispatchRow>> = {}
const notResolved = (): boolean => false

/**
 * The state of an order, as one short line under the answer: each step with a mark for done, in progress, to come, failed or cancelled. The steps
 * come from `lifecycleOf`, which reads records only.
 */
function QmLife({ life, links }: { life: Lifecycle; links: boolean }) {
  const { t, lang } = useT()
  const d = life.decision
  return (
    <div className="qm-life-wrap">
      <ol className="qm-life" aria-label={t('life.aria')} data-testid="qm-life">
        {life.steps.map((s) => (
          <li key={s.id} className="qm-life-step" data-step={s.id} data-state={s.state} title={s.why && s.label !== 'life.failed.why' ? tr(lang, s.why) : undefined}>
            <span className="qm-life-dot" aria-hidden="true" />
            <span>
              {t(s.label, s.label === 'life.failed.why' ? { why: tr(lang, s.why ?? '') } : s.params)}
              {s.simulated ? <span className="qm-life-sim"> ({s.simulated.all ? t('life.sim.all') : t('life.sim.some', { n: s.simulated.n })})</span> : null}
            </span>
            <span className="sr-only">, {t(`life.state.${s.state}`)}</span>
          </li>
        ))}
      </ol>
      {d && links && (
        <Link className="qm-life-link" href={`/consola/decizii${d.work_point_id ? `?punct=${encodeURIComponent(d.work_point_id)}` : ''}#${encodeURIComponent(d.id)}`} title={t('life.decision.title', { id: d.id })} data-testid="qm-life-decision">{t('life.decision', { id: d.id })}</Link>
      )}
    </div>
  )
}

/**
 * QM, the voice assistant, in the corner of Event Control. An orb that is calm, listening, thinking or speaking; the last exchange as
 * text (for a noisy room and for screen readers); push to talk (the button, or Space when no field has the focus); a mute switch; and the
 * five prepared questions. A label says which brain and which voice are on.
 */
export function QmBubble({ docked = false, onFocus, onCover, open, onOpenChange, time, onCamera, onCameraMarks, dispatches = NO_ROWS, resolved = notResolved, links = false, onActed }: QmBubbleProps) {
  const qm = useQm(onFocus, time)
  const { greet, caps } = qm
  // the first time the window is opened on this page, QM greets (once; a muted voice only shows the line)
  useEffect(() => {
    if (open && caps) greet()
  }, [open, caps, greet])
  const [text, setText] = useState('')
  const [queued, setQueued] = useState<string | null>(null)
  const field = useRef<HTMLInputElement>(null)
  // the guided tour writes its question into the field and leaves the sending to the presenter (Enter): nothing is asked from here
  const { t, lang } = useT()
  const tour = useTourStep()
  const wanted = tour?.step.prefill ? { key: tour.visit, text: t(tour.step.prefill) } : null
  const [filled, setFilled] = useState<number | null>(null)
  if (wanted && filled !== wanted.key) {
    setFilled(wanted.key)
    setText(wanted.text)
  }
  const wantedKey = wanted?.key ?? null
  useEffect(() => {
    if (wantedKey !== null) onOpenChange(true)
  }, [wantedKey, onOpenChange])
  useEffect(() => {
    if (wantedKey !== null && open) field.current?.focus({ preventScroll: true })
  }, [wantedKey, open])
  // a sentence relayed from the pitch remote opens the window, so the room sees it being asked
  const relayed = qm.relayed
  useEffect(() => {
    if (relayed > 0) onOpenChange(true)
  }, [relayed, onOpenChange])
  // the short report of the team that closed an incident: QM says it by itself, once (the live poll hands each event to a page once). It is read aloud on the
  // stage screen, and on any screen whose QM window is open; everywhere it is shown as text, in the language QM answers in
  const stage = useIsStage()
  const speakRef = useRef(false)
  useEffect(() => {
    speakRef.current = stage || open
  }, [stage, open])
  const { announce } = qm
  const qmLang = caps?.lang === 'ro' ? 'ro' : 'en'
  useEffect(() => {
    const onLive = (e: Event) => {
      const report = ((e as CustomEvent<LiveEvent[]>).detail ?? []).filter((x) => x.type === 'control.incident_closed').pop()
      if (report) announce(tr(qmLang, report.detail), speakRef.current)
    }
    window.addEventListener(LIVE_BROWSER_EVENT, onLive)
    return () => window.removeEventListener(LIVE_BROWSER_EVENT, onLive)
  }, [announce, qmLang])
  const panel = useRef<HTMLDivElement>(null)
  const busy = qm.state === 'thinking'

  // the camera QM looked through: its cone on the map while the answer is on the screen
  const camera = qm.exchange?.reply?.camera ?? null
  useEffect(() => {
    onCamera?.(camera ? { id: camera.id, x: camera.x, z: camera.z, direction: camera.direction, fov: camera.fov, range: camera.range } : null)
  }, [camera, onCamera])
  const [marks, setMarks] = useState(false)

  // a new answer opens the panel, so it is always readable
  const [seen, setSeen] = useState<unknown>(null)
  if (qm.exchange?.reply && qm.exchange.reply !== seen) {
    setSeen(qm.exchange.reply)
    if (!open) onOpenChange(true)
  }

  useEffect(() => {
    if (!open || docked) return onCover(0)
    const el = panel.current
    if (!el) return
    // on a phone the panel is a sheet over the bottom of the screen, not a column beside the map: it covers nothing on the right
    const measure = () => onCover(window.matchMedia('(max-width: 767.98px)').matches ? 0 : Math.round(el.getBoundingClientRect().width) + 24)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => {
      ro.disconnect()
      onCover(0)
    }
  }, [open, onCover, docked])

  // Space held is push to talk, unless a field, a button or a link has the focus
  const held = useRef(false)
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat || isTyping(e.target) || e.ctrlKey || e.metaKey || e.altKey) return
      e.preventDefault()
      held.current = true
      qm.hold()
    }
    const up = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || !held.current) return
      held.current = false
      qm.release()
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [qm])

  const submit = useCallback(
    (e: FormEvent) => {
      e.preventDefault()
      if (text.trim() === '' || queued) return
      if (busy) setQueued(text)
      else qm.ask(text)
      setText('')
    },
    [qm, text, busy, queued],
  )

  // Wait for the first answer to enter history before interpreting a follow-up.
  // Never take a queued sentence as approval of a prompt the user hadn't seen.
  useEffect(() => {
    if (!queued || busy) return
    const handle = window.setTimeout(() => {
      setQueued(null)
      if (!open || qm.pending || !qm.exchange?.reply || !qm.exchange.said) setText(queued)
      else qm.ask(queued)
    }, 0)
    return () => window.clearTimeout(handle)
  }, [busy, queued, open, qm])

  // the state line of an order: the exchange on the screen when it is about one, else (QM said something by itself, like the report of a team) the last order given
  const ex0 = qm.exchange
  const [orderEx, setOrderEx] = useState<Exchange | null>(null)
  if (ex0?.reply?.records?.order && ex0.reply !== orderEx?.reply && ex0.reply.meta.outcomes.includes('acted')) setOrderEx(ex0)
  const selfSaid = !!ex0?.reply && ex0.said === '' && orderEx !== null
  const lifeEx = selfSaid ? orderEx : (ex0 ?? null)
  // a request that left the room's list (it ended a while ago) keeps the last state it was seen in
  const ids = lifeEx?.reply?.records?.request_ids
  const [known, setKnown] = useState<{ of: unknown; rows: Record<string, DispatchRow> }>({ of: null, rows: {} })
  const lifeReply = lifeEx?.reply ?? null
  const kept = known.of === lifeReply ? known.rows : NO_KNOWN
  const lifeRows = ids && ids.length > 0 ? rowsOf(ids, dispatches, kept) : NO_ROWS
  if (known.of !== lifeReply || lifeRows.some((r) => kept[r.id]?.state !== r.state)) setKnown({ of: lifeReply, rows: Object.fromEntries(lifeRows.map((r) => [r.id, r])) })
  // a „Confirmi?” is good for as long as its own token says: past that the line says so and the two buttons go away
  const pendingToken = qm.pending?.token ?? null
  const [expiredToken, setExpiredToken] = useState<string | null>(null)
  const serverNow = time?.serverNow
  useEffect(() => {
    const exp = pendingExpiry(pendingToken)
    if (pendingToken === null || exp === null) return
    const timer = setTimeout(() => setExpiredToken(pendingToken), Math.max(0, exp - (serverNow?.() ?? Date.now())) + 300)
    return () => clearTimeout(timer)
  }, [pendingToken, serverNow])
  const pendingExpired = pendingToken !== null && expiredToken === pendingToken
  const lifeOf = lifeEx?.reply ? lifecycleOf({ reply: lifeEx.reply, via: lifeEx.via ?? null, pendingExpired, rows: lifeRows, resolved }) : null
  // under words QM said by itself, the last order is shown only once the records say it is closed (the report is then about it)
  const life = selfSaid && !lifeOf?.steps.some((s) => s.label === 'life.resolved') ? null : lifeOf
  // an order that was carried out: the room reads its view again at once
  const actedReply = ex0?.reply && ex0.reply.meta.outcomes.includes('acted') ? ex0.reply : null
  const told = useRef<unknown>(null)
  useEffect(() => {
    if (!actedReply || told.current === actedReply) return
    told.current = actedReply
    onActed?.()
  }, [actedReply, onActed])

  const brain = (qm.brainUsed ?? qm.caps?.brain) === 'claude' ? 'Claude' : 'local'
  const voice = qm.voiceUsed === 'elevenlabs' ? 'ElevenLabs' : t('qm.voice.browser')
  const label = `${brain} · ${voice}${qm.muted ? t('qm.muted') : ''}`
  const stateWord = t(STATE_KEY[qm.state])
  const ex = qm.exchange
  const talkable = qm.mic !== 'none'

  return (
    <section className="qm" data-docked={docked} data-tour="qm" aria-label={t('qm.aria')} data-testid="qm" data-state={qm.state} data-open={open}>
      {open && (
        <div className="qm-panel" ref={panel} data-tour="qm-panel" data-testid="qm-panel">
          <div className="qm-head">
            <div className="min-w-0">
              <h2 className="qm-title">{t('tda.qm.title')}</h2>
              <span className="qm-brain" data-testid="qm-label" title={t('qm.labelTitle')}>{label}</span>
            </div>
            <span className="ml-auto flex flex-none items-center gap-1.5">
              <label className="qm-meta flex items-center gap-1" title={t('qm.camera.tag')}>
                <input type="checkbox" checked={marks} data-testid="qm-camera-marks" onChange={(e) => { setMarks(e.target.checked); onCameraMarks?.(e.target.checked) }} />
                {t('qm.cameras')}
              </label>
              <button type="button" className="qm-icon-btn" style={{ width: '1.9rem', height: '1.9rem' }} data-on={qm.muted} aria-pressed={qm.muted} aria-label={qm.muted ? t('qm.unmute') : t('qm.mute')} title={qm.muted ? t('qm.unmute') : t('qm.muteTitle')} onClick={() => qm.setMuted(!qm.muted)}>
                <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9.500h3.500L12 5.500v13L7.500 14.500H4v-5Z" />{qm.muted ? <path d="m16 9.500 4 5m0-5-4 5" /> : <path d="M16 9a4 4 0 0 1 0 6m2.500-8.500a7.500 7.500 0 0 1 0 11" />}</svg>
              </button>
              <button type="button" className="qm-icon-btn" style={{ width: '1.9rem', height: '1.9rem' }} aria-label={t('qm.close')} onClick={() => onOpenChange(false)}>
                <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M7 7l10 10M17 7 7 17" /></svg>
              </button>
            </span>
          </div>
          {qm.greeting && !ex && <p className="qm-greeting text-footnote text-ink-3" role="status" data-testid="qm-greeting">{qm.greeting}</p>}
        {qm.voiceFallback && (
            <p className="qm-voice-notice" role="status" data-testid="qm-voice-fallback">{t('qm.voiceFallback')}</p>
          )}
          {qm.listen && (
            <div className="qm-listen" role="status" data-testid="qm-listen">
              <span className="qm-listen-bar" aria-hidden="true"><i style={{ width: `${Math.round(qm.listen.level * 100)}%` }} /></span>
              <span>{t('qm.listening', { seconds: qm.listen.seconds })}</span>
            </div>
          )}
          <div className="qm-body" aria-live="polite" aria-atomic="false" data-testid="qm-transcript">
            {!ex && (
              <div className="qm-hero">
                <span className="qm-hero-mic" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.500V21" /></svg>
                </span>
                <div className="min-w-0">
                  <p className="qm-hero-title" aria-hidden="true">{stateWord}</p>
                  <p className="qm-meta">{t('qm.intro')}</p>
                </div>
              </div>
            )}
            {ex && ex.said !== '' && <p className="qm-said">{ex.said}</p>}
            {ex?.error && <p className="qm-answer" data-error="true" role="alert">{ex.error}</p>}
            {ex?.reply && (
              <>
                {/* where the order stands, first: it is the part that changes while the answer stays the same */}
                {life && <QmLife life={life} links={links} />}
                <p className="qm-answer" data-testid="qm-answer">{ex.reply.text}</p>
                {ex.reply.open && ex.reply.open.length > 0 && (
                  <div data-testid="qm-open" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.4rem' }}>
                    {ex.reply.open.map((o) => <a key={o.href} className="qm-chip" href={o.href}>{o.label}</a>)}
                  </div>
                )}
                {ex.reply.camera && (
                  <div data-testid="qm-camera" data-camera={ex.reply.camera.id}>
                    <span className="qm-camera-tag" data-testid="qm-camera-tag">{ex.reply.camera.tag}</span>
                    <svg viewBox="0 0 70 70" role="img" aria-label={`${ex.reply.camera.tag} ${ex.reply.camera.id}`} width="112" height="112" style={{ display: 'block', marginTop: '0.35rem' }}>
                      {ex.reply.camera.sketch.flatMap((row, r) => row.map((v, c) => <rect key={`${r}-${c}`} x={c * 10} y={r * 10} width={9} height={9} rx={1} fill="var(--ds-brand)" opacity={0.06 + 0.9 * v} />))}
                    </svg>
                  </div>
                )}
                {ex.reply.did.length > 0 && <p className="qm-meta">{t('qm.did', { list: ex.reply.did.join(', ') })}</p>}
                {ex.reply.replies.length > 0 && (
                  <details className="qm-replies">
                    <summary className="qm-meta">{t('qm.replies')}</summary>
                    <ul className="qm-meta grid gap-0.5" aria-label={t('qm.replies')}>
                      {ex.reply.replies.map((r) => (
                        <li key={r.name}>{ex.arrived.includes(r.name) ? t('qm.reply.arrived', { name: r.name, seconds: r.seconds }) : t('qm.reply.waiting', { name: r.name })}</li>
                      ))}
                    </ul>
                  </details>
                )}
              </>
            )}
            {qm.pending && !pendingExpired && (
              <div className="flex items-center gap-2" role="group" aria-label={t('qm.confirm.group')}>
                <button type="button" className="qm-chip" style={{ borderColor: 'var(--ds-brand)', color: 'var(--ds-brand-ink)', fontWeight: 600 }} disabled={busy} onClick={() => qm.answer(true)}>{t('qm.confirm.yes')}</button>
                <button type="button" className="qm-chip" disabled={busy} onClick={() => qm.answer(false)}>{t('qm.confirm.no')}</button>
              </div>
            )}
            <div className="qm-quick" role="group" aria-label={t('qm.quick.group')}>
              {QUICK_KEYS.map((k) => t(k)).map((q) => (
                <button key={q} type="button" className="qm-chip" disabled={busy} onClick={() => qm.ask(q)}>{q}</button>
              ))}
            </div>
          </div>
          {queued && <div className="flex items-center gap-2 text-footnote" role="status">
            <span className="min-w-0 flex-1 truncate">{t('qm.queued')} · {queued}</span>
            <button type="button" className="qm-chip" onClick={() => { setText(queued); setQueued(null) }}>{t('qm.cancelQueue')}</button>
          </div>}
          <form className="qm-form" onSubmit={submit}>
            <input ref={field} readOnly={!!queued} className="qm-input" value={text} onChange={(e) => setText(e.target.value)} placeholder={t('qm.placeholder')} aria-label={t('qm.inputAria')} maxLength={400} autoComplete="off" data-testid="qm-input" />
            <button type="submit" className="qm-icon-btn" aria-label={t('qm.send')} disabled={!!queued || text.trim() === ''}><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5m-6 6 6-6 6 6" /></svg></button>
          </form>
        </div>
      )}
      <div className="qm-dock">
        {qm.state !== 'idle' && <span className="qm-state-chip" aria-hidden="true" data-testid="qm-state-word">{stateWord}…</span>}
        <button
          type="button"
          className="qm-icon-btn"
          data-on={qm.state === 'listening'}
          disabled={!talkable || busy}
          aria-label={t('qm.mic')}
          title={talkable ? t('qm.micTitle') : t('qm.micNone')}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            qm.hold()
          }}
          onPointerUp={() => qm.release()}
          onPointerCancel={() => qm.release()}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (qm.state === 'listening' ? qm.release : qm.hold)()
          }}
          data-testid="qm-mic"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.500V21" /></svg>
        </button>
        <button type="button" className="qm-orb" data-state={qm.state} aria-expanded={open} aria-label={t('qm.orb', { state: stateWord, action: t(open ? 'qm.orb.close' : 'qm.orb.open') })} onClick={() => {
          if (qm.state === 'speaking') return qm.stopSpeaking()
          onOpenChange(!open)
          if (!open && docked) requestAnimationFrame(() => field.current?.focus({ preventScroll: true }))
        }} data-testid="qm-orb">
          <span className="qm-orb-ring" aria-hidden="true" />
          <span className="qm-orb-ring2" aria-hidden="true" />
          <span className="qm-orb-core" aria-hidden="true">
            <span className="qm-orb-blob" />
            <span className="qm-orb-blob2" />
          </span>
          <span className="qm-orb-label" aria-hidden="true">QM</span>
          <span className="ec-ask" aria-hidden="true">{qm.state === 'speaking' ? (lang === 'ro' ? 'Oprește vocea' : 'Stop speaking') : open ? (lang === 'ro' ? 'Închide QM' : 'Close QM') : lang === 'ro' ? 'Întreabă QM…' : 'Ask QM…'}</span>
        </button>
      </div>
      <p className="sr-only" role="status">{stateWord}</p>
    </section>
  )
}
