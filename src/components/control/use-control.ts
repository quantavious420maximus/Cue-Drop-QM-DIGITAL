'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { ControlView } from '../../domain/control/view'
import { clockSkew } from '../harta3d/walk'
import { CONTROL_POLL_MS, fetchControl, settleIssue } from '../../lib/control-client'

export interface ControlLive {
  view: ControlView
  skewMs: number
  online: boolean
  /** When the answer arrived (this browser's clock, ms), or null for the first one that came with the page. */
  receivedAt: number | null
  /** Ask now, without waiting for the next beat (after an action). */
  refresh(): void
}

/**
 * The control room's one read: asks `scena_control` every few seconds (not while the tab is hidden), keeps the latest answer and the
 * difference between the server's clock and this browser's. When it sees an issue that somebody acted on has gone, it tells the server
 * once, so the journal says so: that is the only write, and it is made by an event, never by the poll itself.
 */
export function useControl(initial: ControlView, zone: string | null = null): ControlLive {
  const [state, setState] = useState<{ view: ControlView; skewMs: number; online: boolean; receivedAt: number | null }>({ view: initial, skewMs: 0, online: true, receivedAt: null })
  const settled = useRef(new Set<string>())
  const kick = useRef<() => void>(() => undefined)
  const zoneRef = useRef(zone)
  const first = useRef(true)

  useEffect(() => {
    let stopped = false
    let pending = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const schedule = () => {
      pending = false
      if (!stopped && !document.hidden) timer = setTimeout(poll, CONTROL_POLL_MS)
    }
    const poll = async () => {
      if (stopped || pending || document.hidden) return
      pending = true
      const received = Date.now()
      const next = await fetchControl(null, zoneRef.current)
      if (stopped) return
      if (next) {
        setState({ view: next, skewMs: clockSkew(next.at, received), online: true, receivedAt: received })
        for (const card of next.issues) {
          if (card.progress?.stage === 'rezolvat' && !settled.current.has(card.key)) {
            settled.current.add(card.key)
            void settleIssue(card.key)
          }
        }
      } else setState((s) => ({ ...s, online: false }))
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
  }, [])

  // a zone opened or closed asks at once: the numbers of the zone should not wait for the next beat
  useEffect(() => {
    zoneRef.current = zone
    if (first.current) {
      first.current = false
      return
    }
    kick.current()
  }, [zone])

  const refresh = useCallback(() => kick.current(), [])
  return { ...state, refresh }
}
