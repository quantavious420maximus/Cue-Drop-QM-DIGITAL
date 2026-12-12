import { PITCH_STEPS, type PitchStepId } from './steps'

/**
 * The pitch told as one loop: the stakes (a hard evening), the big question (can one person run it from a phone?), the head fake (it looks like an
 * operations tool, it is a machine that sells tickets) and the re-hook (the jury holds it in their own hands, then the ask).
 */
export const BEATS = ['miza', 'intrebarea', 'falsa-pista', 'reagatarea'] as const
export type Beat = (typeof BEATS)[number]

const BEAT_OF: Record<PitchStepId, Beat> = {
  seara: 'miza',
  fraza: 'miza',
  cinci: 'intrebarea',
  intrarea: 'intrebarea',
  poarta: 'intrebarea',
  barul: 'intrebarea',
  scandalul: 'intrebarea',
  tranzitia: 'falsa-pista',
  stratul: 'falsa-pista',
  legatura: 'falsa-pista',
  artistul: 'falsa-pista',
  pagina: 'falsa-pista',
  aprobarea: 'falsa-pista',
  roata: 'falsa-pista',
  clipul: 'falsa-pista',
  cumparare: 'reagatarea',
  'arata-bilet': 'reagatarea',
  codurile: 'reagatarea',
  biletul: 'reagatarea',
  cererea: 'reagatarea',
}

export const beatOf = (id: PitchStepId): Beat => BEAT_OF[id]

/** Where the pitch is in the loop: the moment, its place among the four, and how far through that moment (0 at its first step, 1 at its last). */
export function beatProgress(id: PitchStepId | null): { beat: Beat | null; index: number; within: number } {
  if (id === null) return { beat: null, index: -1, within: 0 }
  const beat = BEAT_OF[id]
  const steps = PITCH_STEPS.filter((s) => BEAT_OF[s.id] === beat).map((s) => s.id)
  const at = steps.indexOf(id)
  return { beat, index: BEATS.indexOf(beat), within: steps.length > 1 ? at / (steps.length - 1) : 1 }
}
