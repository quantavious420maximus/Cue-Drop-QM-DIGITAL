'use client'

import { useSyncExternalStore } from 'react'
import { clampStep, parseTour, serializeTour, STEPS, TOUR_KEY, type TourState, type TourStep } from '../../domain/tour/steps'

/**
 * Where the guided tour is. It lives in this tab's session storage (so a page change keeps it) and in a tiny in-memory store (so the
 * screens that react to a step, QM and the safety panel, follow it). It writes nothing anywhere else: no request, no store, no cookie.
 */
export interface ActiveTour extends TourState {
  /** Counts the moves, so entering the same step twice is two visits. */
  visit: number
}

let current: ActiveTour | null = null
let loaded = false
/** A step was just chosen (start, next, back): the page goes to its place once. A page that was merely opened or reloaded with the tour running is left where it is. */
let moveWanted = false
export const consumeMove = (): boolean => {
  const wanted = moveWanted
  moveWanted = false
  return wanted
}
const listeners = new Set<() => void>()

const read = (): ActiveTour | null => {
  try {
    const saved = parseTour(window.sessionStorage.getItem(TOUR_KEY))
    return saved ? { ...saved, visit: 0 } : null
  } catch {
    return null
  }
}

const persist = (): void => {
  try {
    const text = serializeTour(current)
    if (text === null) window.sessionStorage.removeItem(TOUR_KEY)
    else window.sessionStorage.setItem(TOUR_KEY, text)
  } catch {
    /* session storage may be blocked: the tour then lives until the page changes */
  }
}

const emit = (): void => listeners.forEach((l) => l())

const snapshot = (): ActiveTour | null => {
  if (!loaded && typeof window !== 'undefined') {
    loaded = true
    current = read()
  }
  return current
}

const set = (next: ActiveTour | null): void => {
  loaded = true
  current = next
  persist()
  emit()
}

export const tourStore = {
  start(): void {
    moveWanted = true
    set({ step: 0, auto: false, visit: (current?.visit ?? 0) + 1 })
  },
  stop(): void {
    set(null)
  },
  go(step: number): void {
    const now = snapshot()
    if (!now) return
    moveWanted = true
    set({ ...now, step: clampStep(step), visit: now.visit + 1 })
  },
  setAuto(auto: boolean): void {
    const now = snapshot()
    if (now) set({ ...now, auto })
  },
}

const subscribe = (l: () => void): (() => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export const useTour = (): ActiveTour | null => useSyncExternalStore(subscribe, snapshot, () => null)

/** The step on show, or null when the tour is not running. */
export function useTourStep(): { step: TourStep; visit: number } | null {
  const t = useTour()
  return t ? { step: STEPS[clampStep(t.step)], visit: t.visit } : null
}
