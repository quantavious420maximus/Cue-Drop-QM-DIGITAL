'use client'

import { useEffect, useRef, useState } from 'react'
import type { OrganizerLocation } from '../../domain/locatie/organizer'
import { fetchOverview, LOCATION_POLL_MS } from '../../lib/locatie-client'

/**
 * The organiser's view of location: cells and totals (never a person), asked every few seconds while the room is open, and only for a
 * session that may see it. The totals are always asked for (the indicator); the cells only while the heatmap layer is on.
 */
export function useLocationOverview(enabled: boolean, withCells: boolean): { overview: OrganizerLocation | null; online: boolean } {
  const [state, setState] = useState<{ overview: OrganizerLocation | null; online: boolean }>({ overview: null, online: true })
  const cellsRef = useRef(withCells)
  const kick = useRef<() => void>(() => undefined)

  useEffect(() => {
    if (!enabled) return
    let stopped = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const schedule = () => {
      if (!stopped) timer = setTimeout(poll, LOCATION_POLL_MS)
    }
    const poll = async () => {
      if (stopped) return
      if (document.hidden) return schedule()
      const next = await fetchOverview(cellsRef.current)
      if (stopped) return
      setState((s) => (next ? { overview: next, online: true } : { ...s, online: false }))
      schedule()
    }
    kick.current = () => {
      if (timer) clearTimeout(timer)
      void poll()
    }
    kick.current()
    return () => {
      stopped = true
      if (timer) clearTimeout(timer)
    }
  }, [enabled])

  // the layer turned on (or off) asks at once, so the heatmap does not wait for the next beat
  useEffect(() => {
    cellsRef.current = withCells
    if (enabled) kick.current()
  }, [withCells, enabled])

  return state
}
