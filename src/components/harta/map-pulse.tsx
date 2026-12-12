'use client'

import { useEffect } from 'react'
import type { LiveEvent } from '../../domain/live/types'
import { LIVE_BROWSER_EVENT, workPointsOf } from '../../lib/live-client'

/** Makes the work point of a live event pulse for a moment. Draws nothing: it only finds the map's work points by their `data-work-point`. */
export function MapPulse() {
  useEffect(() => {
    const onLive = (e: Event) => {
      const events = (e as CustomEvent<LiveEvent[]>).detail ?? []
      for (const id of workPointsOf(events)) {
        const el = document.querySelector(`[data-work-point="${CSS.escape(id)}"]`)
        if (!el) continue
        el.classList.remove('point-pulse')
        void (el as SVGElement).getBoundingClientRect()
        el.classList.add('point-pulse')
        window.setTimeout(() => el.classList.remove('point-pulse'), 2600)
      }
    }
    window.addEventListener(LIVE_BROWSER_EVENT, onLive)
    return () => window.removeEventListener(LIVE_BROWSER_EVENT, onLive)
  }, [])
  return null
}
