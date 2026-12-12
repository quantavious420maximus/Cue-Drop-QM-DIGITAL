export type MapChoice = 'plat' | '3d'

export interface ModeInput {
  /** null while the browser has not been asked yet (the server render and the first paint). */
  webgl: boolean | null
  reducedMotion: boolean
  /** What the person chose and the browser remembered. */
  choice: MapChoice | null
  /** The canvas threw, or lost its context. */
  canvasError: boolean
}

export type FlatReason = 'pending' | 'no-webgl' | 'canvas-error' | 'user' | 'reduced-motion'

export interface MapMode {
  mode: 'flat' | '3d'
  reason: FlatReason | null
  /** Whether the 3D scene animates. False only when 3D is on although the person asked for less motion. */
  animate: boolean
  /** Whether the button „Pornește harta 3D” makes sense. */
  offer3d: boolean
}

/**
 * Which map to show. The flat one wins when there is no WebGL, when the canvas failed, when the person chose it, and, until the person
 * says otherwise, when the system asks for less motion. Everything else is the 3D map.
 */
export function decideMapMode(input: ModeInput): MapMode {
  if (input.webgl === null) return { mode: 'flat', reason: 'pending', animate: false, offer3d: false }
  if (!input.webgl) return { mode: 'flat', reason: 'no-webgl', animate: false, offer3d: false }
  if (input.canvasError) return { mode: 'flat', reason: 'canvas-error', animate: false, offer3d: true }
  if (input.choice === 'plat') return { mode: 'flat', reason: 'user', animate: false, offer3d: true }
  if (input.reducedMotion && input.choice !== '3d') return { mode: 'flat', reason: 'reduced-motion', animate: false, offer3d: true }
  return { mode: '3d', reason: null, animate: !input.reducedMotion, offer3d: false }
}

export const parseChoice = (raw: string | null): MapChoice | null => (raw === 'plat' || raw === '3d' ? raw : null)

/**
 * Whether the name the browser gives its graphics renderer is that of a software one (a laptop with no graphics chip, a remote desktop, a headless browser):
 * the map is then drawn by the processor, on the same thread that answers every press and every request of the page. Pure.
 */
export const isSoftwareRenderer = (name: string): boolean => /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name)
