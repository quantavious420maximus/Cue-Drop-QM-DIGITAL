import { useSyncExternalStore } from 'react'
import { isSoftwareRenderer, parseChoice, type MapChoice } from './fallback'

/** Where the choice between the 3D map and the flat one is remembered (per browser). */
export const CHOICE_KEY = 'scena.harta.mod'

const listeners = new Set<() => void>()
let choice: MapChoice | null | undefined

function readChoice(): MapChoice | null {
  if (choice === undefined) {
    try {
      choice = parseChoice(window.localStorage.getItem(CHOICE_KEY))
    } catch {
      choice = null
    }
  }
  return choice
}

function subscribeChoice(listener: () => void): () => void {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key !== CHOICE_KEY) return
    choice = undefined
    listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

/** Remembers the choice (when the browser lets it) and tells every map on the page. */
export function saveChoice(next: MapChoice): void {
  choice = next
  try {
    window.localStorage.setItem(CHOICE_KEY, next)
  } catch {
    /* private window or blocked storage: the choice lasts until the page is closed */
  }
  listeners.forEach((l) => l())
}

/** What the browser remembered; null on the server and before the first paint. */
export const useChoice = (): MapChoice | null => useSyncExternalStore(subscribeChoice, readChoice, () => null)

let webgl: boolean | undefined
let software = false

/** Whether this browser can make a WebGL context. The test context is let go at once. */
export function detectWebgl(): boolean {
  if (webgl === undefined) {
    try {
      const c = document.createElement('canvas')
      const gl = (c.getContext('webgl2') ?? c.getContext('webgl')) as WebGLRenderingContext | WebGL2RenderingContext | null
      webgl = gl !== null
      const info = gl?.getExtension('WEBGL_debug_renderer_info')
      software = !!gl && !!info && isSoftwareRenderer(String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)))
      gl?.getExtension('WEBGL_lose_context')?.loseContext()
    } catch {
      webgl = false
    }
  }
  return webgl
}

/** Whether the browser draws WebGL in software (false when it does not say). The 3D map then starts at its lowest level: see `scene.tsx`. */
export function softwareRenderer(): boolean {
  detectWebgl()
  return software
}

const never = () => () => {}
/** true or false once the browser has been asked; null on the server and while hydrating. */
export const useWebgl = (): boolean | null => useSyncExternalStore(never, detectWebgl, () => null)

const REDUCED = '(prefers-reduced-motion: reduce)'
const subscribeMotion = (listener: () => void): (() => void) => {
  const mq = window.matchMedia(REDUCED)
  mq.addEventListener('change', listener)
  return () => mq.removeEventListener('change', listener)
}
export const useReducedMotion = (): boolean => useSyncExternalStore(subscribeMotion, () => window.matchMedia(REDUCED).matches, () => false)
