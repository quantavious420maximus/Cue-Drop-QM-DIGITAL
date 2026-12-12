'use client'

import { useEffect, useRef, useState } from 'react'
import type { PitchState } from '../../domain/prezentare/state'
import { fetchPitch, PITCH_POLL_MS } from '../../lib/prezentare-client'

/**
 * Asks the server once a second where the pitch is, while `active`. Unlike the live poll it can go on while the tab is hidden (`whileHidden`: the stage screen
 * must follow even when another window is in front); either way, when the tab comes back it asks at once. Only ever reads. `online` is false after a poll
 * that failed.
 */
export function usePitchPoll(active: boolean, onState: (state: PitchState) => void, whileHidden: boolean): boolean {
  const [online, setOnline] = useState(true)
  const handler = useRef(onState)
  useEffect(() => {
    handler.current = onState
  }, [onState])

  useEffect(() => {
    if (!active) return
    let stopped = false
    let busy = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const schedule = () => {
      if (!stopped) timer = setTimeout(poll, PITCH_POLL_MS)
    }
    const poll = async () => {
      if (stopped || busy) return
      if (!whileHidden && document.hidden) return schedule()
      busy = true
      try {
        const state = await fetchPitch()
        if (stopped) return
        setOnline(state !== null)
        if (state) handler.current(state)
      } catch {
        if (!stopped) setOnline(false)
      } finally {
        busy = false
      }
      schedule()
    }
    const onVisible = () => {
      if (document.hidden || stopped) return
      if (timer) clearTimeout(timer)
      void poll()
    }
    document.addEventListener('visibilitychange', onVisible)
    void poll()
    return () => {
      stopped = true
      if (timer) clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [active, whileHidden])

  return online
}
