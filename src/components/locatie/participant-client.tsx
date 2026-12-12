'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { ConsentView } from '../../domain/locatie/participant'
import type { ParticipantView } from '../../domain/locatie/participant'
import type { PlaceQueue, QueueKind } from '../../domain/locatie/queues'
import { addFriendCode, fetchMe, LOCATION_POLL_MS, removeFriendCode, setConsentTo, simulateOutside } from '../../lib/locatie-client'
import { Tabs } from '../ds/segmented'
import { Badge } from '../ui/badge'
import { Button } from '../ui/button'
import { Card } from '../ui/card'
import { heatColor, ParticipantMap } from './participant-map'
import { useT } from '../../lib/i18n/client'
import type { Key, TFn } from '../../lib/i18n'
import { tr } from '../../lib/i18n/glossary-control'
import type { Lang } from '../../lib/i18n/lang'

type Tab = 'harta' | 'baruri' | 'prieteni' | 'aglomeratie' | 'acord'

const TABS: Tab[] = ['harta', 'baruri', 'prieteni', 'aglomeratie', 'acord']

/**
 * The domain answers once, in Romanian, for every language (the agreements, what is lost without them, the answers of the buttons, the names
 * on the map). What the page shows is taken from the dictionary by what the text is, so English never shows the Romanian of the answer.
 * A sentence nobody here knows comes back as it was written.
 */
const SAID: Record<string, Key> = {
  'Nu s-a putut trimite. Încearcă din nou.': 'loc.err.send',
  'Acordul acesta nu există.': 'loc.err.consent',
  'Codul are șase caractere, litere și cifre.': 'loc.err.codeShape',
  'Acesta e codul tău. Dă-l prietenilor.': 'loc.err.codeOwn',
  'Gata. Îl vezi pe hartă când și el te adaugă cu codul tău și are locația pornită.': 'loc.friend.waiting',
  'Festival, între sectoare': 'loc.map.between',
}
const PLACES_EN: Record<string, string> = { 'Parcare mare': 'Large car park', 'Parcare mică': 'Small car park', 'Stația de autocare': 'Coach station', 'Perimetrul festivalului': 'Festival perimeter' }

/** The name of a place or of an area: a name is data, only the few common nouns of the perimeter have an English. */
const place = (lang: Lang, name: string): string => (lang === 'ro' ? name : (PLACES_EN[name] ?? tr(lang, name)))

function said(t: TFn, lang: Lang, text: string): string {
  const key = SAID[text]
  if (key) return t(key)
  if (lang === 'ro') return text
  let m = /^Poți avea cel mult (\d+) de prieteni\.$/.exec(text)
  if (m) return t('loc.err.tooMany', { n: m[1] })
  m = /^(.+): aproape fără așteptare, cam (\d+) min\. Merită acum\.$/.exec(text)
  if (m) return t('loc.offers.bar', { name: place(lang, m[1]), n: m[2] })
  m = /^(.+): încarcă brățara acum, așteptare cam (\d+) min\.$/.exec(text)
  if (m) return t('loc.offers.topup', { name: place(lang, m[1]), n: m[2] })
  m = /^(.+) \(simulat\)$/.exec(text)
  if (m) return t('loc.f.simulated', { name: m[1] })
  m = /^Prieten ([A-Z0-9]+)$/.exec(text)
  if (m) return t('loc.f.friend', { code: m[1] })
  return text
}

/** The view of the page, kept fresh: asks again every few seconds (not while the tab is hidden) and right after a change. */
function useParticipant(barcode: string, initial: ParticipantView) {
  const [view, setView] = useState(initial)
  const [online, setOnline] = useState(true)
  const kick = useRef<() => void>(() => undefined)
  useEffect(() => {
    let stopped = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const schedule = () => {
      if (!stopped) timer = setTimeout(poll, LOCATION_POLL_MS)
    }
    const poll = async () => {
      if (stopped) return
      if (document.hidden) return schedule()
      const next = await fetchMe(barcode)
      if (stopped) return
      if (next) {
        setView(next)
        setOnline(true)
      } else setOnline(false)
      schedule()
    }
    kick.current = () => {
      if (timer) clearTimeout(timer)
      void poll()
    }
    const onVisible = () => {
      if (!document.hidden) kick.current()
    }
    document.addEventListener('visibilitychange', onVisible)
    schedule()
    return () => {
      stopped = true
      if (timer) clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [barcode])
  const refresh = useCallback(() => kick.current(), [])
  return { view, online, refresh }
}

/**
 * One agreement, with Yes and No as two equal buttons: the same size, the same look, neither one pushed. The answer in force carries a check mark and a
 * darker edge, never the brand colour, so the current state does not read as the recommended one. The first paragraph says what is asked; the rest folds.
 */
function ConsentCard({ c, busy, onChoose, hint }: { c: ConsentView; busy: boolean; onChoose(on: boolean): void; hint?: string }) {
  const { t } = useT()
  const on = c.state.on
  // the same paragraphs the domain wrote, read from the dictionary by their place (a test keeps the Romanian of the two the same)
  const title = t(`loc.c.${c.kind}.title`)
  const [lead, ...rest] = c.body.map((p, i) => {
    const key = `loc.c.${c.kind}.b${i + 1}`
    const text = t(key as Key)
    return text === key ? p : text
  })
  return (
    <Card aria-labelledby={`acord-${c.kind}`} data-testid={`consent-${c.kind}`}>
      <h2 id={`acord-${c.kind}`} className="ds-section-title">{title}</h2>
      {lead && <p className="ds-subtitle mt-2">{lead}</p>}
      {rest.length > 0 && (
        <details className="ds-how mt-1">
          <summary>{t('loc.c.fullText')}</summary>
          <div className="ds-how-body">
            {rest.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </details>
      )}
      <p className="ds-body mt-3" data-testid="consent-state">
        {t('loc.c.now')} <strong className="text-ink">{on ? t('loc.c.on') : t('loc.c.off')}</strong>
      </p>
      {hint && <p className="ds-body mt-1">{hint}</p>}
      <div className="mt-3 grid grid-cols-2 gap-3" role="group" aria-label={t('loc.c.choice', { title })}>
        <Button type="button" variant="ghost" size="lg" disabled={busy} aria-pressed={on} className="ds-consent" onClick={() => onChoose(true)}>{t(`loc.c.${c.kind}.yes`)}</Button>
        <Button type="button" variant="ghost" size="lg" disabled={busy} aria-pressed={!on} className="ds-consent" onClick={() => onChoose(false)}>{t('loc.c.no')}</Button>
      </div>
    </Card>
  )
}

/** What a participant who has not agreed does not get, and the button to start. Everything else of the ticket works the same. */
function Locked({ view, onStart, busy }: { view: ParticipantView; onStart(): void; busy: boolean }) {
  const { t } = useT()
  const LOST: Key[] = ['loc.lost.1', 'loc.lost.2', 'loc.lost.3', 'loc.lost.4']
  return (
    <Card data-testid="locked">
      <h2 className="ds-section-title">{t('loc.locked.title')}</h2>
      <p className="mt-2 text-sm">{t('loc.locked.lead')}</p>
      <ul className="mt-2 grid list-disc gap-1 pl-5 text-sm">
        {view.lost.map((l, i) => (
          <li key={l}>{LOST[i] ? t(LOST[i]) : l}</li>
        ))}
      </ul>
      <div className="mt-4">
        <Button type="button" size="lg" className="w-full" disabled={busy} onClick={onStart}>{t('loc.locked.start')}</Button>
      </div>
    </Card>
  )
}

function QueueRow({ q, near }: { q: PlaceQueue; near: boolean }) {
  const { t, lang } = useT()
  const down = q.status === 'indisponibil'
  const tone = down ? 'error' : q.wait_min >= 8 ? 'error' : q.wait_min >= 4 ? 'warn' : 'success'
  return (
    <li className="grid gap-1 rounded-ctl border border-edge px-3 py-2 text-sm" data-testid="queue-row">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-medium">{place(lang, q.name)}{near ? <span className="ml-2 text-xs text-ink-3">{t('loc.q.nearest')}</span> : null}</span>
        <Badge tone={tone}>{down ? t('loc.q.down') : q.wait_min <= 0 ? t('loc.q.none') : t('loc.q.wait', { n: q.wait_min })}</Badge>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-sunken" aria-hidden="true">
        <div className="h-full rounded-full" style={{ width: `${Math.max(2, Math.round(q.fullness * 100))}%`, background: heatColor(q.fullness) }} />
      </div>
      <p className="text-xs text-ink-3">
        {down ? t('loc.q.downLine') : t('loc.q.line', { queue: q.queue, fullness: t(q.fullness >= 0.75 ? 'loc.q.full' : q.fullness >= 0.4 ? 'loc.q.busy' : 'loc.q.free'), rate: q.per_minute, unit: t(q.kind === 'toalete' ? 'loc.q.visits' : 'loc.q.payments') })}
      </p>
    </li>
  )
}

function Queues({ view }: { view: ParticipantView }) {
  const { t } = useT()
  const { me, queues } = view
  const dist = (q: PlaceQueue): number => (me.x === null || me.z === null ? 0 : Math.hypot(q.x - me.x, q.z - (me.z as number)))
  const groups: QueueKind[] = ['bar', 'toalete', 'topup']
  return (
    <div className="grid gap-4">
      <p className="text-xs text-ink-3">{t('loc.q.note')}</p>
      {groups.map((k) => {
        const list = queues.filter((q) => q.kind === k)
        if (list.length === 0) return null
        const sorted = [...list].sort((a, b) => (me.x === null ? a.wait_min - b.wait_min : dist(a) - dist(b)) || a.name.localeCompare(b.name, 'ro', { numeric: true }))
        return (
          <section key={k} aria-label={t(`loc.q.${k}`)}>
            <h3 className="mb-2 text-sm font-semibold">{t(`loc.q.${k}`)}</h3>
            <ul className="grid gap-2">
              {sorted.slice(0, 8).map((q, i) => (
                <QueueRow key={q.id} q={q} near={me.x !== null && i === 0} />
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

function Friends({ view, barcode, busy, run }: { view: ParticipantView; barcode: string; busy: boolean; run: (f: () => Promise<{ ok: boolean; message: string | null; errors: string[] }>) => Promise<string | null> }) {
  const { t, lang } = useT()
  const [code, setCode] = useState('')
  const [note, setNote] = useState<string | null>(null)
  return (
    <div className="grid gap-4">
      <Card>
        <p className="text-sm">{t('loc.f.myCode')}</p>
        <p className="mt-1 font-mono text-2xl tracking-widest" data-testid="my-code">{view.code ?? t('loc.f.codeSoon')}</p>
        <p className="mt-2 text-xs text-ink-3">{t('loc.f.rule')}</p>
      </Card>
      <form
        className="grid gap-2"
        onSubmit={async (e) => {
          e.preventDefault()
          const message = await run(() => addFriendCode(barcode, code))
          setNote(message)
          setCode('')
        }}
      >
        <label htmlFor="cod-prieten" className="text-sm font-medium">{t('loc.f.addLabel')}</label>
        <div className="flex gap-2">
          <input id="cod-prieten" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={12} autoComplete="off" spellCheck={false} placeholder="ABC123" className="ds-field min-w-0 flex-1 font-mono text-base tracking-widest text-ink" />
          <Button type="submit" disabled={busy || code.trim() === ''}>{t('loc.f.add')}</Button>
        </div>
        {note && <p role="status" className="text-sm text-ink-3">{said(t, lang, note)}</p>}
        <p className="text-xs text-ink-3">
          {t('loc.f.demoCodes')}{' '}
          {view.demo_friend_codes.map((c, i) => (
            <button key={c} type="button" className="mr-2 font-mono ds-link" onClick={() => setCode(c)}>{c}{['Ana', 'Tudor', 'Irina'][i] ? ` (${['Ana', 'Tudor', 'Irina'][i]})` : ''}</button>
          ))}
        </p>
      </form>
      <section aria-label={t('loc.f.addedAria')}>
        <h3 className="mb-2 text-sm font-semibold">{t('loc.f.added')}</h3>
        {view.added.length === 0 ? (
          <p className="text-sm text-ink-3">{t('loc.f.nobody')}</p>
        ) : (
          <ul className="grid gap-2">
            {view.added.map((f) => {
              const seen = view.friends[view.added.filter((x) => x.visible).findIndex((x) => x.code === f.code)]
              return (
                <li key={f.code} className="flex items-center justify-between gap-2 rounded-ctl border border-edge px-3 py-2 text-sm">
                  <span><span className="font-mono tracking-wider">{f.code}</span> {f.visible && seen ? <span>· {said(t, lang, seen.label)}</span> : null}</span>
                  <span className="flex items-center gap-2">
                    <Badge tone={f.visible ? 'success' : 'neutral'}>{f.visible ? t('loc.f.visible') : t('loc.f.pending')}</Badge>
                    <button type="button" className="text-xs ds-link" disabled={busy} onClick={() => void run(() => removeFriendCode(barcode, f.code))}>{t('loc.f.remove')}</button>
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}

/**
 * The participant's page: consent first, then the map, the queues, the friends and the crowd. Every part of it is drawn from one answer
 * (`scena_locMe`) that is empty until the participant agrees. Simulated data throughout, and it says so.
 */
export function ParticipantClient({ barcode, initial }: { barcode: string; initial: ParticipantView }) {
  const { t, lang } = useT()
  const { view, online, refresh } = useParticipant(barcode, initial)
  const [tab, setTab] = useState<Tab>(initial.active ? 'harta' : 'acord')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  const run = useCallback(
    async (f: () => Promise<{ ok: boolean; message: string | null; errors: string[] }>): Promise<string | null> => {
      setBusy(true)
      setError(null)
      setFailed(false)
      const r = await f()
      setBusy(false)
      if (!r.ok) setError(r.errors[0] ?? null)
      setFailed(!r.ok)
      refresh()
      return r.ok ? r.message : (r.errors[0] ?? null)
    },
    [refresh],
  )
  const choose = (kind: string, on: boolean) => void run(() => setConsentTo(barcode, kind, on))
  const start = () => {
    choose('locatie', true)
    setTab('harta')
  }
  const active = view.active
  const location = view.consents.find((c) => c.kind === 'locatie')
  const offers = view.consents.find((c) => c.kind === 'oferte')

  return (
    <div className="grid gap-5" data-testid="participant-page">
      <header>
        <p className="ds-eyebrow">{t('loc.eyebrow')}</p>
        <h1 className="ds-ticket-title">{t('loc.title')}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          <Badge tone="warn">{t('loc.simulated')}</Badge>
          <span className="text-ink-3">{t('loc.clock', { clock: view.clock })}</span>
          <span className={online ? 'text-ok-ink' : 'text-scarlet-ink'} aria-live="polite">{online ? t('loc.online') : t('loc.offline')}</span>
        </div>
      </header>

      <Tabs<Tab> label={t('loc.eyebrow')} value={tab} onChange={setTab} options={TABS.map((id) => ({ id, label: t(`loc.tab.${id}`) }))} className="ds-seg-scroll" />

      {failed && <p role="alert" className="text-sm text-scarlet-ink">{error ? said(t, lang, error) : t('loc.err.generic')}</p>}

      {tab === 'acord' && (
        <div className="grid gap-4">
          {location && <ConsentCard c={location} busy={busy} onChoose={(on) => choose('locatie', on)} />}
          {offers && <ConsentCard c={offers} busy={busy} onChoose={(on) => choose('oferte', on)} hint={active ? undefined : t('loc.c.offersHint')} />}
          <p className="text-xs text-ink-3" data-testid="consent-note">{t('loc.c.note')}</p>
          {active && (
            <Card>
              <h2 className="ds-section-title">{t('loc.demo.title')}</h2>
              <p className="mt-1 text-sm text-ink-3">{t('loc.demo.sub')}</p>
              <div className="mt-3">
                <Button type="button" variant="ghost" disabled={busy} onClick={() => void run(() => simulateOutside(barcode, view.me.status !== 'in_afara'))}>
                  {view.me.status === 'in_afara' ? t('loc.demo.back') : t('loc.demo.out')}
                </Button>
              </div>
            </Card>
          )}
        </div>
      )}

      {tab !== 'acord' && !active && <Locked view={view} busy={busy} onStart={start} />}

      {tab === 'harta' && active && (
        <div className="grid gap-4">
          {view.me.status === 'in_afara' ? (
            <Card data-testid="outside-note">
              <p className="ds-section-title">{t('loc.map.outside')}</p>
              <p className="mt-1 text-sm">{t('loc.map.outsideMsg')}</p>
            </Card>
          ) : (
            <p className="text-sm" data-testid="where-am-i">{t('loc.map.youAreIn')} <strong>{view.me.zone ? (SAID[view.me.zone] ? t(SAID[view.me.zone]) : place(lang, view.me.zone)) : null}</strong></p>
          )}
          <ParticipantMap ground={view.ground} me={view.me.x !== null && view.me.z !== null ? { x: view.me.x, z: view.me.z } : null} friends={view.friends.map((f) => ({ ...f, label: said(t, lang, f.label) }))} label={t('loc.map.aria')} meLabel={t('loc.map.me')} nameOf={(n) => place(lang, n)} />
          <p className="text-xs text-ink-3">{t('loc.map.perimeter')}</p>
          {view.offers_on ? (
            <Card data-testid="offers">
              <h2 className="ds-section-title">{t('loc.offers.title')}</h2>
              <ul className="mt-2 grid list-disc gap-1 pl-5 text-sm">
                {view.offers.map((o) => (
                  <li key={o}>{said(t, lang, o)}</li>
                ))}
              </ul>
            </Card>
          ) : (
            <p className="text-sm text-ink-3">{t('loc.offers.off')}</p>
          )}
        </div>
      )}
      {tab === 'baruri' && active && <Queues view={view} />}
      {tab === 'prieteni' && active && <Friends view={view} barcode={barcode} busy={busy} run={run} />}
      {tab === 'aglomeratie' && active && (
        <div className="grid gap-3">
          <ParticipantMap ground={view.ground} me={view.me.x !== null && view.me.z !== null ? { x: view.me.x, z: view.me.z } : null} heat={view.heat} label={t('loc.heat.aria')} meLabel={t('loc.map.me')} nameOf={(n) => place(lang, n)} />
          <div className="flex items-center gap-2 text-xs text-ink-3" aria-hidden="true">
            <span>{t('loc.heat.less')}</span>
            <span className="h-2 flex-1 rounded-full" style={{ background: `linear-gradient(90deg, ${heatColor(0)}, ${heatColor(0.5)}, ${heatColor(1)})` }} />
            <span>{t('loc.heat.more')}</span>
          </div>
          <p className="text-xs text-ink-3">{t('loc.heat.note')}</p>
        </div>
      )}
    </div>
  )
}
