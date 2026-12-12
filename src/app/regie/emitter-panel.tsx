'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Badge } from '../../components/ds/badge'
import { useT } from '../../lib/i18n/client'
import { localeOf } from '../../lib/i18n/lang'
import { Button } from '../../components/ui/button'

export interface EmitterView {
  running: boolean
  started_at: string | null
  last_tick_at: string | null
  sent_total: number
  last_error: string | null
  cursor: string | null
}

type Answer = { ok?: boolean; emitter?: EmitterView; more?: boolean; sent?: number; active?: boolean; error?: { message?: string } }

const BEAT_MS = 3000
/** A running emitter that has sent nothing for this long while the simulation has people inside is stalled. */
export const STALL_MS = 120_000

/**
 * „Emițător de evenimente”: turns the simulation into individual events and sends them to /api/ingest/events with the demo producer's key,
 * which the server holds. There is no timer on a serverless host, so this page is the beat: while the emitter runs and this page is open,
 * it asks for a tick every three seconds (a catch-up from the opening answers `more` and is asked again at once). Close the page and the feed stops.
 */
export function EmitterPanel({ initial }: { initial: EmitterView }) {
  const { t, lang, num } = useT()
  const when = (iso: string | null): string => (iso ? new Date(iso).toLocaleTimeString(localeOf(lang)) : t('emitter.never'))
  const [state, setState] = useState<EmitterView>(initial)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const [lastSent, setLastSent] = useState<number | null>(null)
  const [stalled, setStalled] = useState(false)
  const lastProgress = useRef<number | null>(null)
  const running = useRef(initial.running)

  const call = useCallback(async (action: 'start' | 'stop' | 'tick'): Promise<Answer | null> => {
    try {
      const res = await fetch('/api/regie/emitator', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action }), cache: 'no-store' })
      const body = (await res.json().catch(() => null)) as Answer | null
      if (body?.emitter) setState(body.emitter)
      if (action === 'start') {
        lastProgress.current = Date.now()
        setStalled(false)
      }
      if (action === 'tick' && res.ok && typeof body?.sent === 'number') {
        setLastSent(body.sent)
        const t = Date.now()
        if (body.sent > 0 || lastProgress.current === null) lastProgress.current = t
        setStalled(body.sent === 0 && body.active === true && t - lastProgress.current > STALL_MS)
      }
      if (!res.ok) setProblem(body?.error?.message ?? `Răspuns ${res.status}.`)
      else setProblem(null)
      return res.ok ? body : null
    } catch {
      setProblem('Nu pot ajunge la server.')
      return null
    }
  }, [])

  useEffect(() => {
    running.current = state.running
  }, [state.running])

  useEffect(() => {
    if (!state.running) return
    let stopped = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const beat = async () => {
      if (stopped || !running.current) return
      const answer = await call('tick')
      if (stopped) return
      timer = setTimeout(beat, answer?.more ? 50 : BEAT_MS)
    }
    timer = setTimeout(beat, 0)
    return () => {
      stopped = true
      if (timer) clearTimeout(timer)
    }
  }, [state.running, call])

  const toggle = async () => {
    setBusy(true)
    await call(state.running ? 'stop' : 'start')
    setBusy(false)
  }

  return (
    <div className="grid gap-3" data-testid="emitter-panel">
      <p className="flex flex-wrap items-center gap-2 text-sm">
        <Badge tone={state.running ? 'ok' : 'neutral'} data-testid="emitter-state">{state.running ? t('emitter.running') : t('emitter.stopped')}</Badge>
        <span className="text-ink-3" data-testid="emitter-sent">{t('emitter.sent', { n: num(state.sent_total), at: when(state.last_tick_at) })}{lastSent !== null ? `, ${t('emitter.batch', { n: num(lastSent) })}` : ''}</span>
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant={state.running ? 'ghost' : 'primary'} disabled={busy} onClick={() => void toggle()} data-testid="emitter-toggle">
          {state.running ? t('emitter.stop') : t('emitter.start')}
        </Button>
      </div>
      {state.running && stalled && <p role="alert" className="text-sm text-scarlet-ink" data-testid="emitter-stalled">Emițătorul rulează, dar nu a trimis niciun eveniment de 2 minute, deși simularea are oameni înăuntru. Oprește-l și pornește-l din nou; dacă rămâne așa, verifică cheia și ceasul demo.</p>}
      {(problem || state.last_error) && <p role="alert" className="text-sm text-scarlet-ink">{problem ?? state.last_error}</p>}
    </div>
  )
}
