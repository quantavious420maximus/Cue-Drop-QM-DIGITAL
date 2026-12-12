'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, useTransition } from 'react'
import { Segmented } from '../../../components/ds/segmented'
import { Badge } from '../../../components/ui/badge'
import { Button } from '../../../components/ui/button'
import { LAYOUTS, type WallLayout, type WallState } from '../../../domain/scenarii/wall-types'
import { POLL_MS } from '../../../lib/live-client'
import { ConnectionPill } from '../../../components/live/live-bar'
import { PANE_FRAME_NAME } from '../../../lib/pane'
import type { PaneRole } from '../../../domain/scenarii/types'
import { useT } from '../../../lib/i18n/client'
import { tr } from '../../../lib/i18n/glossary-pages'
import { trScenario } from '../../../lib/i18n/glossary-scenarios'
import type { TFn } from '../../../lib/i18n'
import { frameSrc, gridPlan, highlightOf, keepUnchanged, parseWall, pulses, wallRequest } from '../../../lib/wall-client'
import { ResetButton } from '../../reset-button'
import { EvacuationBanner } from '../../../components/siguranta/evacuation-banner'
import { nextStepAction, startScenarioAction, stopScenarioAction } from '../actions'

interface ScenarioChoice {
  id: string
  title: string
  blocked: string | null
}

/** The step line in the wall's language: the same words as `stepLine` of the wall client, in Romanian or English. */
function stepText(wall: WallState, t: TFn): string {
  if (!wall.scenario) return t('pg.wall.pick')
  if (wall.step_index === 0) return t('pg.wall.ready', { n: wall.scenario.steps })
  const base = t('pg.wall.step', { i: wall.step_index, n: wall.scenario.steps })
  if (!wall.done) return base
  return t(wall.run?.status === 'oprit' ? 'pg.wall.stepStopped' : 'pg.wall.stepDone', { base })
}

const ROLE_KEY = { client: 'pg.role.client', artist: 'pg.role.artist', organizator: 'pg.role.organizator', echipa: 'pg.role.echipa', public: 'pg.role.public' } as const
const roleText = (role: PaneRole, t: TFn): string => t(ROLE_KEY[role])

/** What the page shows while the wall is read: in the visitor's language. */
export function WallLoading() {
  const { t } = useT()
  return <p className="p-5 text-ink-3">{t('pg.wall.loading')}</p>
}

/** The director's wall: one frame per role, the step and the decision in large type, the controls underneath. */
export function Wall({ initial, scenarios, initialScenario }: { initial: WallState; scenarios: ScenarioChoice[]; initialScenario: string | null }) {
  const { t, lang } = useT()
  const [wall, setWall] = useState<WallState>(initial)
  const [chosen, setChosen] = useState<string | null>(initialScenario)
  const [layout, setLayout] = useState<WallLayout>(initial.layout)
  const [mode, setMode] = useState<'automat' | 'manual'>('manual')
  const [online, setOnline] = useState(true)
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const [busy, run] = useTransition()
  const want = useRef({ chosen, layout })
  const ask = useRef<() => void>(() => {})

  useEffect(() => {
    want.current = { chosen, layout }
    const url = new URL(window.location.href)
    if (chosen) url.searchParams.set('scenariu', chosen)
    else url.searchParams.delete('scenariu')
    url.searchParams.set('dispunere', layout)
    window.history.replaceState(null, '', url)
  }, [chosen, layout])

  // Every 2 seconds, like the screens inside the panes (and not while the tab is hidden).
  useEffect(() => {
    let stopped = false
    let timer: ReturnType<typeof setTimeout> | undefined
    let ticket = 0
    let pending: AbortController | undefined
    const poll = async () => {
      if (stopped) return
      if (timer) clearTimeout(timer)
      pending?.abort()
      const mine = ++ticket
      const asked = want.current
      if (!document.hidden) {
        try {
          pending = new AbortController()
          const signal = AbortSignal.any([pending.signal, AbortSignal.timeout(10000)])
          const res = await fetch('/api/graphql', { signal, method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(wallRequest(asked.chosen, asked.layout)), cache: 'no-store' })
          const next = res.ok ? parseWall(await res.json()) : null
          // an answer to a question that is not the current one is thrown away
          if (!stopped && mine === ticket && asked.chosen === want.current.chosen && asked.layout === want.current.layout) {
            setOnline(next !== null)
            if (next) setWall((before) => ({ ...next, panes: keepUnchanged(before.panes, next.panes) }))
          }
        } catch {
          if (!stopped && mine === ticket) setOnline(false)
        }
      }
      if (mine !== ticket) return
      pending = undefined
      if (!stopped && !document.hidden) timer = setTimeout(poll, POLL_MS)
    }
    ask.current = () => void poll()
    const onVisible = () => !document.hidden && void poll()
    document.addEventListener('visibilitychange', onVisible)
    void poll()
    return () => {
      stopped = true
      pending?.abort()
      if (timer) clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  const going = wall.run?.status === 'in_curs'
  // the next poll must already ask about the new choice, so it is written down before the poll starts
  const pick = (id: string) => {
    want.current = { ...want.current, chosen: id }
    setChosen(id)
    ask.current()
  }
  const pickLayout = (next: WallLayout) => {
    want.current = { ...want.current, layout: next }
    setLayout(next)
    ask.current()
  }
  const report = (r: { error: string } | { done: string } | null) => {
    if (r) setMessage('error' in r ? { tone: 'error', text: r.error } : { tone: 'ok', text: r.done })
    ask.current()
  }
  const start = () => {
    const id = going ? null : (chosen ?? wall.scenario?.id ?? null)
    if (!id) return
    const form = new FormData()
    form.set('id', id)
    form.set('mode', mode)
    run(async () => report(await startScenarioAction(null, form)))
  }
  const blockedWhy = scenarios.find((s) => s.id === (chosen ?? wall.scenario?.id))?.blocked ?? null
  const plan = gridPlan(wall.panes)
  const manualRun = going && wall.run?.mode === 'manual'

  return (
    <div className="flex flex-1 flex-col gap-3" data-testid="perete">
      {wall.evacuation && <EvacuationBanner className="evac-wall" zone={wall.evacuation.zone} exercise={wall.evacuation.exercise} minutes={wall.evacuation.minutes} />}
      <section aria-label={t('pg.wall.stepNow')} className="rounded-card border border-edge bg-surface px-5 py-3">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h1 className="ds-section-title">{wall.scenario ? trScenario(lang, wall.scenario.title) : t('pg.wall.title')}</h1>
          <p className="ds-section-title text-brand-ink" data-testid="pas">{stepText(wall, t)}</p>
          {going && <Badge tone="accent">{t(wall.run?.mode === 'automat' ? 'regie.mode.auto' : 'regie.mode.manual')}</Badge>}
          <span className="ml-auto"><ConnectionPill online={online} inline /></span>
        </div>
        {wall.current ? (
          <p className="mt-1 text-3xl font-semibold leading-tight" data-testid="propozitie">{trScenario(lang, wall.current.caption)}</p>
        ) : (
          <p className="mt-1 text-2xl leading-tight text-ink-3">{wall.scenario ? trScenario(lang, wall.scenario.summary) : t('pg.wall.idle')}</p>
        )}
        {wall.current?.decision && (
          <p className="mt-2 rounded-ctl border border-warn px-3 py-2 text-lg" data-testid="decizie">
            <span className="font-semibold text-warn-ink">{t('pg.wall.human')} </span>
            {trScenario(lang, wall.current.decision)}
          </p>
        )}
        {wall.next && (
          <p className="mt-2 text-base text-ink-3" data-testid="urmeaza">
            <span className="font-semibold text-ink">{t('pg.wall.next')} </span>
            {trScenario(lang, wall.next.caption)}
          </p>
        )}
      </section>

      <section aria-label={t('pg.wall.panes')} className="flex min-h-[28rem] flex-1 gap-3 max-sm:min-h-0 max-sm:flex-col" data-testid="panouri">
        {plan.length === 0 && <p className="m-auto py-10 text-center text-ink-3">{t('pg.wall.noPanes')}</p>}
        {plan.map(({ pane, kind, width }) => {
          const mark = highlightOf(wall, pane.id)
          return (
            <div
              key={`${wall.scenario?.id ?? 'eveniment'}:${pane.id}`}
              data-pane={pane.id}
              data-highlight={mark ?? undefined}
              style={width ? { width, flex: `0 0 ${width}px` } : undefined}
              className={`relative flex min-w-0 flex-col overflow-hidden border-2 bg-sunken max-sm:!w-full max-sm:!flex-none max-sm:h-[34rem] ${kind === 'phone' ? 'rounded-[2rem]' : 'flex-1 rounded-card'} ${mark === 'actor' ? 'border-brand shadow-[0_0_0_3px_var(--ds-brand)]' : mark === 'next' ? 'border-dashed border-warn' : 'border-edge'}`}
            >
              <div className="flex items-center gap-2 border-b border-edge px-4 py-1.5 text-sm">
                <Badge tone={mark === 'actor' ? 'accent' : 'neutral'}>{roleText(pane.role, t)}</Badge>
                <span className="truncate font-semibold">{trScenario(lang, tr(lang, pane.title))}</span>
                {mark === 'actor' && <span className="ml-auto text-xs font-semibold text-brand-ink">{t('pg.wall.acting')}</span>}
                {mark === 'next' && <span className="ml-auto text-xs font-semibold text-warn-ink">{t('pg.wall.upNext')}</span>}
              </div>
              <iframe name={PANE_FRAME_NAME} title={`${roleText(pane.role, t)}: ${trScenario(lang, tr(lang, pane.title))}`} src={frameSrc(pane.href)} className="w-full flex-1 bg-transparent" />
              {pulses(wall, pane.id) && <span key={`${pane.id}:${wall.scenario?.id}:${wall.step_index}`} aria-hidden="true" className="wall-pulse pointer-events-none absolute inset-0" />}
            </div>
          )
        })}
      </section>

      <section aria-label={t('pg.wall.controls')} className="grid gap-2 rounded-card border border-edge bg-surface px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" disabled={busy || !manualRun} onClick={() => run(async () => report(await nextStepAction()))}>{t('pg.wall.nextStep')}</Button>
          <Segmented
            label={t('pg.wall.howRuns')}
            disabled={going}
            value={(going ? wall.run?.mode ?? mode : mode) as 'automat' | 'manual'}
            onChange={(m) => setMode(m)}
            options={[{ id: 'automat', label: t('pg.wall.auto') }, { id: 'manual', label: t('pg.wall.manual') }]}
          />
          <Button type="button" variant="ghost" disabled={busy || going || !(chosen ?? wall.scenario?.id) || blockedWhy !== null} onClick={start}>{t('pg.wall.start')}</Button>
          <Button type="button" variant="danger" disabled={busy || !going} onClick={() => run(async () => report(await stopScenarioAction()))}>{t('pg.wall.stop')}</Button>
          <ResetButton />
          <label className="flex min-w-0 items-center gap-2 text-sm max-sm:order-first max-sm:w-full sm:ml-auto">
            <span className="flex-none">{t('pg.wall.scenario')}</span>
            <select value={going ? (wall.scenario?.id ?? '') : (chosen ?? '')} disabled={going} onChange={(e) => pick(e.target.value)} className="ds-field min-w-0 max-sm:flex-1 sm:!w-auto sm:max-w-[22rem]">
              {!(chosen ?? wall.scenario) && <option value="">{t('pg.wall.pick')}</option>}
              {scenarios.map((s, i) => <option key={s.id} value={s.id}>{i + 1}. {trScenario(lang, s.title)}</option>)}
            </select>
          </label>
          <label className="flex min-w-0 items-center gap-2 text-sm max-sm:w-full">
            <span className="flex-none">{t('pg.wall.layout')}</span>
            <select value={layout} onChange={(e) => pickLayout(e.target.value as WallLayout)} className="ds-field min-w-0 max-sm:flex-1 sm:!w-auto">
              {LAYOUTS.map((l) => <option key={l.id} value={l.id}>{t(l.id === 'eveniment' ? 'pg.wall.layout.eveniment' : 'pg.wall.layout.scenariu')}</option>)}
            </select>
          </label>
          <Link className="text-sm ds-link" href="/regie">{t('nav.regie')}</Link>
        </div>
        {blockedWhy && !going && <p className="text-sm text-warn-ink">{trScenario(lang, blockedWhy)}</p>}
        {message && <p role={message.tone === 'error' ? 'alert' : 'status'} className={`text-sm ${message.tone === 'error' ? 'text-scarlet-ink' : 'text-ok-ink'}`}>{trScenario(lang, message.text)}</p>}
        <p className="text-xs text-ink-3">{t('pg.wall.foot')}</p>
      </section>
    </div>
  )
}
