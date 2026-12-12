import { useSyncExternalStore } from 'react'

/** „Calitate” of the map: Auto lets the frame time decide, Înaltă keeps the most figures and the finest light, Economică the fewest. */
export type Quality = 'auto' | 'high' | 'eco'
export const QUALITY_KEY = 'scena.harta.calitate'
export const QUALITY_LABEL: Record<Quality, string> = { auto: 'Auto', high: 'Înaltă', eco: 'Economică' }
export const QUALITIES: readonly Quality[] = ['auto', 'high', 'eco']
export const isQuality = (v: unknown): v is Quality => v === 'auto' || v === 'high' || v === 'eco'

/** What each level of the ladder costs: the most figures, the shadow map, the ambient occlusion, the pixel ratio. */
export interface Profile {
  cap: number
  shadowMap: number
  ao: 'off' | 'low' | 'high'
  dpr: [number, number]
}

/** The ladder Auto walks down when the frame is slow, from the best to the cheapest. */
export const LADDER: readonly Profile[] = [
  { cap: 25_000, shadowMap: 2048, ao: 'high', dpr: [1.5, 2] },
  { cap: 20_000, shadowMap: 2048, ao: 'high', dpr: [1.25, 2] },
  { cap: 12_000, shadowMap: 1024, ao: 'low', dpr: [1, 2] },
  { cap: 8_000, shadowMap: 1024, ao: 'low', dpr: [1, 1.5] },
  { cap: 5_000, shadowMap: 1024, ao: 'off', dpr: [1, 1] },
]
/** Auto starts one step below the best: 20 000 figures. */
export const AUTO_START = 1

export const profileOf = (q: Quality, step: number): Profile => (q === 'high' ? LADDER[0] : q === 'eco' ? LADDER[LADDER.length - 1] : LADDER[Math.min(LADDER.length - 1, Math.max(0, step))])

/**
 * Watches frame times: when the smoothed frame time stays above `limitMs` for `holdMs`, `push` says so once and starts counting again. Pure,
 * so it can be tested without a GPU. A frame that took more than a second (the tab was hidden) counts for nothing.
 */
export function createGovernor(limitMs = 20, holdMs = 2000): { push(dtMs: number, nowMs: number): boolean; reset(nowMs: number): void } {
  let ema = 0
  let since: number | null = null
  return {
    push(dtMs, nowMs) {
      if (dtMs > 1000 || dtMs <= 0) return false
      ema = ema === 0 ? dtMs : ema * 0.9 + dtMs * 0.1
      if (ema <= limitMs) {
        since = null
        return false
      }
      if (since === null) since = nowMs
      if (nowMs - since >= holdMs) {
        since = null
        ema = 0
        return true
      }
      return false
    },
    reset(nowMs) {
      ema = 0
      since = nowMs
      since = null
    },
  }
}

/**
 * Watches for a renderer that cannot cope at all (a laptop with no graphics chip draws the map in software): `frames` frames in a row that each took more
 * than `limitMs`. `push` says so once per run of such frames. The governor above steps down one level at a time and counts a frame of more than a second
 * for nothing, so on such a renderer it would rebuild the crowd four times, or never; this one sends the scene straight to the lowest level. Pure. One long
 * frame (the tab was hidden, a rebuild) is never a run.
 */
export function createStallWatch(limitMs = 300, frames = 4): { push(dtMs: number): boolean } {
  let run = 0
  return {
    push(dtMs) {
      if (dtMs <= limitMs) {
        run = 0
        return false
      }
      run += 1
      return run === frames
    },
  }
}

const listeners = new Set<() => void>()
let current: Quality | undefined

const read = (): Quality => {
  if (current === undefined) {
    try {
      const v = window.localStorage.getItem(QUALITY_KEY)
      current = isQuality(v) ? v : 'auto'
    } catch {
      current = 'auto'
    }
  }
  return current
}

/** Remembers the choice in this browser and tells the map. */
export function saveQuality(next: Quality): void {
  current = next
  try {
    window.localStorage.setItem(QUALITY_KEY, next)
  } catch {
    /* blocked storage: the choice lasts until the page is closed */
  }
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void): (() => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
export const useQuality = (): Quality => useSyncExternalStore(subscribe, read, () => 'auto')

/** What the map says about its crowd, for the legend: „1 siluetă ≈ N persoane”. */
export interface CrowdInfo {
  perFigure: number
  figures: number
  step: number
}
let info: CrowdInfo | null = null
const infoListeners = new Set<() => void>()
export function setCrowdInfo(next: CrowdInfo | null): void {
  if (info && next && info.perFigure === next.perFigure && info.figures === next.figures && info.step === next.step) return
  info = next
  infoListeners.forEach((l) => l())
}
const subscribeInfo = (l: () => void): (() => void) => {
  infoListeners.add(l)
  return () => infoListeners.delete(l)
}
export const useCrowdInfo = (): CrowdInfo | null => useSyncExternalStore(subscribeInfo, () => info, () => null)
