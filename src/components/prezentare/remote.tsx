'use client'

import { LoopBar, Prompter } from './prompter'
import { PrompterStage } from './prompter-stage'
import { MapPad, VoiceToQm } from './remote-extras'
import './prezentare.css'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState, useTransition, type FormEvent } from 'react'
import { back, goStep, MAX_SAY, next, setLength, type PitchResult, type PitchState } from '../../domain/prezentare/state'
import { MESSAGE_STEPS, MOVEMENTS, numberOf, PITCH_STEPS, stepOf, type PitchAction, type PitchLength, type PitchStep } from '../../domain/prezentare/steps'
import type { PitchMessageFacts } from '../../domain/mesaj-artist/views'
import type { Key } from '../../lib/i18n'
import { fetchPitchFacts, nudgeClip, PITCH_FACTS_POLL_MS } from '../../lib/prezentare-client'
import type { PitchCommand } from '../../domain/prezentare/store'
import { pitchAction, pitchStepAction, type RemoteResult } from '../../app/telecomanda/actions'
import { useT } from '../../lib/i18n/client'
import { Badge } from '../ds/badge'
import { Button, ButtonLink } from '../ds/button'
import { Card } from '../ds/card'
import { Input } from '../ds/field'
import { Segmented } from '../ds/segmented'
import { LangSwitch } from '../lang-switch'
import { SelfiePanel } from './selfie-panel'
import { usePitchPoll } from './use-pitch'

type Note = { tone: 'ok' | 'error'; text: string } | null

/** What the press will most likely give, worked out on the phone so the card changes under the finger; the server's answer replaces it a moment later. */
function expected(state: PitchState, cmd: PitchCommand): PitchResult | null {
  const now = new Date()
  switch (cmd.type) {
    case 'next':
      return next(state, now)
    case 'back':
      return back(state, now)
    case 'go':
      return goStep(state, cmd.stepId, now)
    case 'length':
      return setLength(state, cmd.length, now)
    default:
      return null
  }
}

/**
 * The remote, on the owner's phone: where the stage screen is, the step on show with what to say and its buttons, „Înapoi” and „Înainte” under the thumb, the
 * length, every step to jump to, and a field that sends QM a sentence. Each press is a server action; the page then shows the state that came back, without a
 * reload. It asks the server once a second only to learn that the stage screen followed.
 */
export function Remote({ initial }: { initial: PitchState }) {
  const { t } = useT()
  const [state, setState] = useState(initial)
  const [note, setNote] = useState<Note>(null)
  const [text, setText] = useState('')
  const [name, setName] = useState(initial.demoName)
  const [pending, start] = useTransition()
  // remote or prompter: kept on this phone only
  const [mode, setMode] = useState<'remote' | 'prompter'>('remote')
  const [full, setFull] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => window.localStorage.getItem('pz-mode') === 'prompter' && setMode('prompter'), 0)
    return () => clearTimeout(id)
  }, [])
  const pickMode = (m: 'remote' | 'prompter') => {
    setMode(m)
    window.localStorage.setItem('pz-mode', m)
  }
  // a poll that started before a press must not put the old state back
  const presses = useRef(0)
  const pendingRef = useRef(false)

  const online = usePitchPoll(
    true,
    useCallback((polled: PitchState) => {
      const at = presses.current
      setState((current) => {
        if (at !== presses.current || pendingRef.current) return current
        return polled.epoch !== current.epoch || polled.rev > current.rev || (polled.rev === current.rev && polled.ackRev >= current.ackRev) ? polled : current
      })
    }, []),
    false,
  )

  // what arrived from the artist, where the sample stands and who bought: asked only while one of those steps is on, and again right after a press
  const onMessage = state.stepId !== null && MESSAGE_STEPS.includes(state.stepId)
  const [facts, setFacts] = useState<PitchMessageFacts | null>(null)
  const [factsTick, setFactsTick] = useState(0)
  useEffect(() => {
    if (!onMessage) return
    let stopped = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const ask = async () => {
      if (stopped) return
      if (!document.hidden) {
        const next = await fetchPitchFacts()
        if (!stopped && next) setFacts(next)
        // a clip in work moves on only when somebody asks HeyGen about it: the phone asks for the sample and the clip made ahead, like the pages do
        const working = (s: string | undefined): boolean => s === 'queued' || s === 'processing'
        if (!stopped && next) for (const c of [next.artist.sample, next.demo.clip]) if (c && working(c.status)) await nudgeClip(c.id)
      }
      if (!stopped) timer = setTimeout(ask, PITCH_FACTS_POLL_MS)
    }
    void ask()
    return () => {
      stopped = true
      if (timer) clearTimeout(timer)
    }
  }, [onMessage, factsTick])

  const settle = useCallback(
    (r: RemoteResult, before: PitchState) => {
      if (r.ok) {
        setState(r.state)
        setNote(r.done ? { tone: 'ok', text: r.done } : null)
      } else {
        setState(r.state ?? before)
        setNote({ tone: 'error', text: r.error })
      }
    },
    [],
  )

  const press = useCallback(
    (job: () => Promise<RemoteResult>, cmd?: PitchCommand) => {
      const before = state
      presses.current++
      pendingRef.current = true
      const guess = cmd ? expected(before, cmd) : null
      if (guess?.ok) setState(guess.state)
      setNote(null)
      start(async () => {
        try {
          settle(await job(), before)
        } catch {
          setState(before)
          setNote({ tone: 'error', text: t('pz.err.generic') })
        } finally {
          pendingRef.current = false
          presses.current++
          setFactsTick((n) => n + 1)
        }
      })
    },
    [settle, state, t],
  )
  const send = useCallback((cmd: PitchCommand) => press(() => pitchAction(cmd), cmd), [press])

  const step: PitchStep | null = state.stepId ? stepOf(state.stepId) : null
  const total = PITCH_STEPS.length
  const followed = state.rev > 0 && state.ackRev >= state.rev
  const status = !online ? 'offline' : state.rev === 0 ? 'idle' : followed ? 'followed' : 'waiting'
  const statusText = t(status === 'offline' ? 'pz.remote.offline' : status === 'idle' ? 'pz.remote.idle' : status === 'followed' ? 'pz.remote.followed' : 'pz.remote.waiting')

  const submitSay = (e: FormEvent) => {
    e.preventDefault()
    const said = text.trim()
    if (said === '') return setNote({ tone: 'error', text: t('pz.err.EMPTY_SAY') })
    setText('')
    send({ type: 'say', text: said })
  }

  // the demo client's first name: a card at the top before the presentation; folded under one line while it runs, so the step stays first on the screen
  const prepForm = (
    <form
      className="pz-prep-form"
      onSubmit={(e) => {
        e.preventDefault()
        send({ type: 'demo-name', name })
      }}
    >
      <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} aria-label={t('pz.prep.field')} placeholder={t('pz.prep.field')} autoComplete="off" enterKeyHint="done" data-testid="remote-demo-name" />
      <Button type="submit" variant="secondary" size="lg" disabled={name.trim() === state.demoName} data-testid="remote-demo-save">{t('pz.prep.save')}</Button>
    </form>
  )

  const actionButton = (s: PitchStep, a: PitchAction) => {
    if (a.kind === 'pending') {
      return (
        <li key={a.id}>
          <Button variant="secondary" size="lg" className="pz-action" disabled aria-label={t('pz.remote.pending.aria', { label: t(a.label) })} data-testid={`pitch-action-${a.id}`} data-kind="pending">
            <span className="pz-action-label">{t(a.label)}</span>
            <Badge tone="neutral" pill>{t('pz.remote.pending')}</Badge>
          </Button>
        </li>
      )
    }
    if (a.kind === 'selfie') {
      return (
        <li key={a.id} data-testid={`pitch-action-${a.id}`} data-kind="selfie">
          <SelfiePanel artist={a.artist} facts={facts} demoName={state.demoName} onChanged={() => setFactsTick((n) => n + 1)} />
        </li>
      )
    }
    if (a.kind === 'phone') {
      // opens on the phone itself: the camera and the microphone used are the phone's own
      return (
        <li key={a.id}>
          <ButtonLink href={a.href} prefetch={false} variant={s.actions.some((x) => x.kind === 'selfie') ? 'secondary' : 'primary'} size="lg" className="pz-action" data-testid={`pitch-action-${a.id}`} data-kind="phone">
            <span className="pz-action-label">{t(a.label)}</span>
            <Badge tone="neutral" pill>{t('pz.facts.phone')}</Badge>
          </ButtonLink>
        </li>
      )
    }
    const artist = facts?.artist ?? null
    // a press that cannot do anything yet is not offered: approving needs a ready sample, a destination needs the approval, a ticket needs a purchase
    const off = a.kind === 'approve' ? artist !== null && (!artist.sample_ready || artist.state === 'approved') : a.kind === 'destination' ? artist !== null && artist.state !== 'approved' : a.kind === 'ticket' ? facts !== null && facts.purchase === null : false
    const on = a.kind === 'destination' ? (artist?.destinations.includes(a.to) ?? false) : a.kind === 'approve' ? artist?.state === 'approved' : null
    return (
      <li key={a.id}>
        <Button variant={a.kind === 'say' || a.kind === 'approve' ? 'primary' : 'secondary'} size="lg" className="pz-action" disabled={off} aria-pressed={a.kind === 'destination' ? on === true : undefined} onClick={() => press(() => pitchStepAction(s.id, a.id))} data-testid={`pitch-action-${a.id}`} data-kind={a.kind} data-on={on === null ? undefined : String(on)}>
          <span className="pz-action-label">{t(a.label)}</span>
          {a.kind === 'say' && <span className="pz-action-said" lang="en">{a.text}</span>}
          {a.kind === 'destination' && artist && <Badge tone={on ? 'ok' : 'neutral'} pill>{t(on ? 'pz.facts.on' : 'pz.facts.off')}</Badge>}
          {a.kind === 'approve' && on && <Badge tone="ok" pill>{t('pz.facts.approved')}</Badge>}
        </Button>
      </li>
    )
  }

  return (
    <main className="pz-remote" data-testid="remote" data-step={state.stepId ?? ''} data-rev={state.rev} data-pending={pending}>
      <header className="pz-top">
        <div className="min-w-0">
          <h1 className="pz-top-title">{t('pz.remote.title')}</h1>
          <p className="ds-subtitle">{t('pz.remote.subtitle')}</p>
        </div>
        <LangSwitch />
      </header>

      <p key={`${state.epoch}|${state.rev}|${status}`} className="pz-status" role="status" data-state={status} data-testid="remote-status">
        <span className="pz-status-dot" aria-hidden="true" />
        {statusText}
      </p>
      {state.ackRev === 0 && online && <p className="pz-hint" data-testid="remote-hint">{t('pz.remote.hint')}</p>}

      {state.stepId === null && (
        <Card className="pz-card grid gap-3" data-testid="remote-prep">
          <div className="grid gap-1">
            <h2 className="ds-section-title">{t('pz.prep.title')}</h2>
            <p className="ds-subtitle">{t('pz.prep.note')}</p>
          </div>
          {prepForm}
        </Card>
      )}

      <Segmented<'remote' | 'prompter'>
        label={t('pz.mode.label')}
        value={mode}
        onChange={pickMode}
        options={[
          { id: 'remote', label: t('pz.mode.remote'), props: { 'data-testid': 'remote-mode-remote' } },
          { id: 'prompter', label: t('pz.mode.prompter'), props: { 'data-testid': 'remote-mode-prompter' } },
        ]}
      />

      <div className="grid gap-1">
        <Segmented<PitchLength>
          label={t('pz.remote.length')}
          value={state.length}
          onChange={(length) => length !== state.length && send({ type: 'length', length })}
          options={[
            { id: 'full', label: t('pz.remote.length.full'), props: { 'data-testid': 'remote-length-full' } },
            { id: 'short', label: t('pz.remote.length.short'), props: { 'data-testid': 'remote-length-short' } },
          ]}
        />
        <p className="ds-subtitle text-center">{t(state.length === 'short' ? 'pz.remote.length.short.note' : 'pz.remote.length.full.note')}</p>
      </div>

      <Card className="pz-step" aria-live="polite" data-testid="remote-step">
        {step ? (
          <>
            <p className="pz-eyebrow">{t('pz.mv.label', { n: step.movement, name: t(`pz.mv.${step.movement}`) })}</p>
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <h2 className="pz-step-title" data-testid="remote-step-title">{t(step.title)}</h2>
              <span className="pz-step-count" data-testid="remote-step-count">{t('pz.remote.stepOf', { at: numberOf(step.id), of: total })}</span>
            </div>
            {state.length === 'short' && !step.inShort && <p className="ds-subtitle">{t('pz.remote.notInShort')}</p>}
            {mode === 'prompter' ? (
              <>
                <Prompter key={step.id} stepId={step.id} lines={step.say.map((key) => t(key))} />
                <p className="pz-prompter-tip">{t('pz.prompter.tip')}</p>
                <Button variant="secondary" size="lg" onClick={() => setFull(true)} data-testid="prompter-open">{t('pz.prompter.open')}</Button>
                {full && (
                  <PrompterStage
                    key={step.id}
                    stepId={step.id}
                    title={t(step.title)}
                    count={t('pz.remote.stepOf', { at: numberOf(step.id), of: total })}
                    lines={step.say.map((key) => t(key))}
                    onBack={() => send({ type: 'back' })}
                    onNext={() => send({ type: 'next' })}
                    onClose={() => setFull(false)}
                  />
                )}
                {step.note && (
                  <details className="pz-note">
                    <summary>{t('pz.remote.noteFold')}</summary>
                    {t(step.note)}
                  </details>
                )}
              </>
            ) : (
              <>
                {step.note && <p className="pz-note">{t(step.note)}</p>}
                <section aria-label={t('pz.remote.say')} className="pz-say">
                  {step.say.length === 0 ? <p className="ds-subtitle">{t('pz.remote.noSay')}</p> : step.say.map((key) => <p key={key}>{t(key)}</p>)}
                </section>
                <LoopBar stepId={step.id} />
              </>
            )}
            {step.actions.length > 0 && <ul className="pz-actions" aria-label={t('pz.remote.actions')}>{step.actions.map((a) => actionButton(step, a))}</ul>}
            {onMessage && facts && (
              <section className="pz-facts" aria-label={t('pz.facts.title')} data-testid="remote-facts" data-state={facts.artist.state} data-purchase={facts.purchase?.barcode ?? ''}>
                <h3 className="pz-eyebrow">{t('pz.facts.title')}</h3>
                {(step.id === 'pagina' || step.id === 'aprobarea') && (
                  <>
                    <p data-testid="remote-facts-state">{t('pz.facts.state', { name: facts.artist.name, state: t(`ma.state.${facts.artist.state}` as Key) })}</p>
                    <p data-testid="remote-facts-material">{t(facts.artist.portrait ? 'pz.facts.portrait.yes' : 'pz.facts.portrait.no')} {t(facts.artist.voice ? 'pz.facts.voice.yes' : 'pz.facts.voice.no')} {t(facts.artist.sample_ready ? 'pz.facts.sample.yes' : 'pz.facts.sample.no')}</p>
                  </>
                )}
                {step.id === 'cumparare' && <p data-testid="remote-facts-demo">{t('pz.facts.demo', { name: facts.demo.name })}</p>}
                {(step.id === 'pagina' || step.id === 'aprobarea' || step.id === 'cumparare') && (
                  <p data-testid="remote-facts-premade" data-status={facts.demo.clip?.status ?? ''} data-attached={facts.demo.clip?.attached ? 'true' : undefined}>
                    {!facts.demo.clip
                      ? t('pz.facts.premade.none', { name: facts.demo.name })
                      : facts.demo.clip.attached
                        ? t('pz.facts.premade.attached', { name: facts.demo.name })
                        : facts.demo.clip.status === 'failed'
                          ? t('pz.facts.premade.failed', { name: facts.demo.name, reason: facts.demo.clip.failure ? `${facts.demo.clip.failure.message || facts.demo.clip.failure.code}` : '' })
                          : t('pz.facts.premade.status', { name: facts.demo.name, status: t(`pz.facts.premade.s.${facts.demo.clip.status}` as Key) })}
                    {facts.demo.clip && !facts.demo.clip.attached && facts.artist.state !== 'approved' && <> {t('pz.facts.premade.gate')}</>}
                  </p>
                )}
                {(step.id === 'biletul' || step.id === 'arata-bilet') &&
                  (facts.purchase ? (
                    <>
                      <p data-testid="remote-facts-purchase">{t('pz.facts.purchase', { name: facts.purchase.first_name, artist: facts.purchase.artist_name })}</p>
                      <p data-testid="remote-facts-clip">{facts.purchase.clip ? t('pz.facts.clip', { status: t(`ma.clip.status.${facts.purchase.clip}` as Key) }) : t('pz.facts.clip.none')}</p>
                      {facts.purchase.premade && <p data-testid="remote-facts-clip-premade">{t('pz.facts.clip.premade')}</p>}
                    </>
                  ) : (
                    <p data-testid="remote-facts-purchase">{t('pz.facts.purchase.none')}</p>
                  ))}
              </section>
            )}
          </>
        ) : (
          <>
            <h2 className="pz-step-title" data-testid="remote-step-title">{t('pz.remote.notStarted')}</h2>
            <p className="ds-body">{t('pz.remote.notStarted.body')}</p>
          </>
        )}
      </Card>

      <Card className="pz-card grid gap-3" data-testid="remote-qm">
        <div className="grid gap-1">
          <h2 className="ds-section-title">{t('pz.qm.title')}</h2>
          <p className="ds-subtitle">{t('pz.qm.note')}</p>
        </div>
        <VoiceToQm onSend={(said) => send({ type: 'say', text: said })} />
        <form className="pz-qm-form" onSubmit={submitSay}>
          <Input value={text} onChange={(e) => setText(e.target.value)} maxLength={MAX_SAY} placeholder={t('pz.qm.placeholder')} aria-label={t('pz.qm.field')} autoComplete="off" enterKeyHint="send" data-testid="remote-qm-input" />
          <Button type="submit" size="lg" data-testid="remote-qm-send">{t('pz.qm.send')}</Button>
        </form>
        <div className="pz-pair" role="group" aria-label={t('pz.qm.answers')}>
          <Button variant="secondary" size="lg" onClick={() => send({ type: 'say', text: 'Yes' })} data-testid="remote-qm-yes">{t('pz.qm.yes')}</Button>
          <Button variant="secondary" size="lg" onClick={() => send({ type: 'say', text: 'No' })} data-testid="remote-qm-no">{t('pz.qm.no')}</Button>
        </div>
      </Card>

      <Card className="pz-card grid gap-3" data-testid="remote-map-card">
        <h2 className="ds-section-title">{t('pz.map.title')}</h2>
        <MapPad disabled={pending} onCommand={(cmd) => send({ type: 'map', cmd })} />
      </Card>

      {state.stepId !== null && (
        <details className="ds-how" data-testid="remote-prep">
          <summary>{t('pz.facts.demo', { name: state.demoName })}</summary>
          <div className="ds-how-body grid gap-2">
            <p className="ds-subtitle">{t('pz.prep.note')}</p>
            {prepForm}
          </div>
        </details>
      )}

      <nav aria-label={t('pz.remote.nav')} className="grid gap-3" data-testid="remote-steps">
        <h2 className="ds-section-title">{t('pz.remote.steps')}</h2>
        {MOVEMENTS.map((m) => (
          <section key={m} className="grid gap-1.5" aria-label={t('pz.mv.label', { n: m, name: t(`pz.mv.${m}`) })}>
            <h3 className="pz-eyebrow">{t('pz.mv.label', { n: m, name: t(`pz.mv.${m}`) })}</h3>
            <ol className="grid gap-1.5">
              {PITCH_STEPS.filter((s) => s.movement === m).map((s) => {
                const n = numberOf(s.id)
                const here = s.id === state.stepId
                return (
                  <li key={s.id}>
                    <button type="button" className="pz-jump" aria-current={here ? 'step' : undefined} aria-label={t('pz.remote.jump', { n, title: t(s.title) })} data-dim={state.length === 'short' && !s.inShort ? 'true' : undefined} onClick={() => send({ type: 'go', stepId: s.id })} data-testid={`remote-jump-${s.id}`}>
                      <span className="pz-jump-n" aria-hidden="true">{n}</span>
                      <span className="pz-jump-title">{t(s.title)}</span>
                      {here && <Badge tone="brand" pill>{t('pz.remote.current')}</Badge>}
                    </button>
                  </li>
                )
              })}
            </ol>
          </section>
        ))}
      </nav>

      <div className="pz-foot">
        <Link className="ds-link" href="/prezentare/ecran" prefetch={false}>{t('pz.remote.screenLink')}</Link>
        <Button variant="quiet" size="md" disabled={state.stepId === null} onClick={() => send({ type: 'stop' })} data-testid="remote-stop">{t('pz.remote.stop')}</Button>
      </div>

      <div className="pz-bar" data-testid="remote-bar">
        {note && <p className="pz-bar-note" role={note.tone === 'error' ? 'alert' : 'status'} data-tone={note.tone} data-testid="remote-note">{note.text}</p>}
        <div className="pz-bar-row">
          <Button variant="secondary" size="lg" className="pz-bar-back" onClick={() => send({ type: 'back' })} data-testid="remote-back">{t('pz.remote.back')}</Button>
          <Button size="lg" className="pz-bar-next" onClick={() => send({ type: 'next' })} data-testid="remote-next">{t('pz.remote.next')}</Button>
        </div>
      </div>
    </main>
  )
}
