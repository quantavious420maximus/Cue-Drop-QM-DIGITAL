import type { ArtistModel, ClipFormat, ClipSpec, ClipStyle } from './types'

/** How long the simulated engine „trains”, from the approval of a scan: first a short pause, then the training, then the model is ready. */
export const APPROVED_SECONDS = 6
export const TRAINING_SECONDS = 45

export interface ClipRequestInput {
  model: Pick<ArtistModel, 'id' | 'artist_name'>
  track: string
  format: ClipFormat
  style: ClipStyle
  text: string
}

/**
 * What makes the model and the clips. Two ways to do it: `simulatedEngine` (the default, here) and an own engine that will train a LoRA
 * and render real video on the owner's GPU. Nothing in the app calls anything outside: Studio imports no SDK and makes no network request.
 */
export interface StudioEngine {
  id: 'simulat' | 'propriu'
  /** Where the model of a scan is kept, as a private reference the domain never lets out. */
  modelPath(scanId: string): string
  /** Seconds from the approval of a scan until the model is ready. */
  trainingSeconds: number
  /** The clip, as a description that a screen draws. The simulated engine draws abstract motion and the artist's name as text. */
  makeClip(input: ClipRequestInput): ClipSpec
}

/** FNV-1a: a small, stable number from a text. Same request, same clip. */
export function hashText(text: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h >>> 0
}

const PALETTES: [string, string, string][] = [
  ['#ff4d6d', '#ffb703', '#1b1b3a'],
  ['#4cc9f0', '#7209b7', '#10002b'],
  ['#80ed99', '#38a3a5', '#0b132b'],
  ['#ffd166', '#ef476f', '#1d1128'],
  ['#c77dff', '#48bfe3', '#14213d'],
]
const MOTIONS = ['pulse', 'wave', 'orbit', 'grid'] as const

/** The default engine: no model is trained, no media is made; a clip is a deterministic description of abstract motion. */
export const simulatedEngine: StudioEngine = {
  id: 'simulat',
  modelPath: (scanId) => `engine://simulat/${scanId}`,
  trainingSeconds: APPROVED_SECONDS + TRAINING_SECONDS,
  makeClip(input) {
    const seed = hashText(`${input.model.id}|${input.track}|${input.format}|${input.style}|${input.text}`)
    return {
      seed,
      palette: PALETTES[seed % PALETTES.length],
      motion: MOTIONS[(seed >>> 3) % MOTIONS.length],
      seconds: input.style === 'minimal' ? 8 : 12 + (seed % 7),
      aspect: input.format === 'tiktok' ? '9:16' : '4:5',
      headline: input.model.artist_name,
      track: input.track,
      caption: input.text,
    }
  },
}

/**
 * The place left for the own engine (a LoRA trained on a GPU, real rendering). It is not built: choosing it fails loudly instead of pretending.
 * When it exists it implements `StudioEngine` and the three calls above are the only places that need to change.
 */
export const ownEngine: StudioEngine = {
  id: 'propriu',
  modelPath: () => {
    throw new Error('Motorul propriu (LoRA) nu e construit încă: Studio rulează cu motorul simulat.')
  },
  trainingSeconds: Number.POSITIVE_INFINITY,
  makeClip: () => {
    throw new Error('Motorul propriu (LoRA) nu e construit încă: Studio rulează cu motorul simulat.')
  },
}

/** The engine in use. Only the simulated one exists. */
export const activeEngine: StudioEngine = simulatedEngine
