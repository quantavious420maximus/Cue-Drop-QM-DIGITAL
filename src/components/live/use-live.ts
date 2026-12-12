'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import type { LiveEvent } from '../../domain/live/types'
import type { Conn } from './connection'
import { useConnection } from './use-connection'
import { LIVE_BROWSER_EVENT, liveRequest, parseLive, POLL_MS, pushToasts, TOAST_MS } from '../../lib/live-client'

export interface LiveState {
  toasts: LiveEvent[]
  /** false after a poll that failed: the screen is not getting updates right now. */
  online: boolean
  /** When the last poll succeeded, whether the last one failed and whether the tab is hidden: what the pill is allowed to say. */
  conn: Conn
  dismiss(seq: number): void
}

/**
 * Asks the server every 2 seconds what is new for this role (nothing is asked while the tab is hidden),
 * reads the page's data again when something relevant happened, and keeps the latest notifications for the screen.
 * `initialSeq` is where the page's own data was read; without it the first answer only says where the journal is.
 */
export function useLive(role: string, subject?: string, initialSeq = -1): LiveState {
  const router = useRouter()
  const [toasts, setToasts] = useState<LiveEvent[]>([])
  const [online, setOnline] = useState(true)
  const { conn, mark } = useConnection()

  useEffect(() => {
    let stopped = false
    let pending = false
    let timer: ReturnType<typeof setTimeout> | undefined
    let seq = initialSeq

    const schedule = () => {
      pending = false
      if (!stopped && !document.hidden) timer = setTimeout(poll, POLL_MS)
    }
    const poll = async () => {
      if (stopped || pending || document.hidden) return
      pending = true // the visibility handler asks again at once when the tab is back
      try {
        const res = await fetch('/api/graphql', { signal: AbortSignal.timeout(10000), method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(liveRequest(role, subject, seq)), cache: 'no-store' })
        const live = res.ok ? parseLive(await res.json()) : null
        if (stopped) return
        if (!live) {
          setOnline(false)
          mark(false)
          return schedule()
        }
        setOnline(true)
        mark(true)
        const first = seq < 0
        seq = live.seq
        if (!first && live.events.length > 0) {
          setToasts((current) => pushToasts(current, live.events))
          window.dispatchEvent(new CustomEvent<LiveEvent[]>(LIVE_BROWSER_EVENT, { detail: live.events }))
        }
        if (!first && (live.changed || live.events.length > 0)) router.refresh()
      } catch {
        if (!stopped) {
          setOnline(false)
          mark(false)
        }
      }
      schedule()
    }
    const onVisible = () => {
      if (!document.hidden && !stopped) {
        if (timer) clearTimeout(timer)
        void poll()
      }
    }

    document.addEventListener('visibilitychange', onVisible)
    void poll()
    return () => {
      stopped = true
      if (timer) clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [role, subject, initialSeq, router, mark])

  // each notification leaves on its own after a while
  useEffect(() => {
    if (toasts.length === 0) return
    const oldest = toasts[0].seq
    const timer = setTimeout(() => setToasts((current) => current.filter((t) => t.seq !== oldest)), TOAST_MS)
    return () => clearTimeout(timer)
  }, [toasts])

  const dismiss = useCallback((seq: number) => setToasts((current) => current.filter((t) => t.seq !== seq)), [])
  return { toasts, online, conn, dismiss }
}
