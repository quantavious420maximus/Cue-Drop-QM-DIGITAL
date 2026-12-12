import { AttemptLimiter } from '../../lib/limiter'

/** At most this many QM turns per session in `TURN_WINDOW_MS`. */
export const MAX_TURNS = 30
/** The owner's session gets twice as many: rehearsals before a presentation are long. */
export const MAX_TURNS_OWNER = 60
export const TURN_WINDOW_MS = 10 * 60 * 1000
/** What is spoken is at most this many words (it was 60, which cut lists and the confirmations of several orders). The voice plays long answers sentence by sentence. */
export const MAX_SPOKEN_WORDS = 140
/** Characters of one spoken line sent to the voice service. */
export const MAX_TTS_CHARS = 400
/** What a person may type or say in one turn. */
export const MAX_INPUT_CHARS = 400
/** Recorded speech: at most 60 seconds (it was 20) and 4 MB (it was 1 MB; a Vercel function takes a body of at most 4.5 MB). At 24 kbit/s the 60 seconds are about 180 KB. */
export const MAX_AUDIO_SECONDS = 60
export const MAX_AUDIO_BYTES = 4_000_000
/** The model answers in a few sentences. */
export const MODEL_MAX_TOKENS = 700
/** How many model round trips one turn may take (one to ask for tools, one to answer, a spare). */
export const MODEL_MAX_STEPS = 4
/** After this long the model is given up on and the local engine answers. */
export const MODEL_TIMEOUT_MS = 8000

export const newTurnLimiter = (): AttemptLimiter => new AttemptLimiter(MAX_TURNS, TURN_WINDOW_MS)

/** Counts one turn for `key`; false when the session has used all of its turns in the window. */
export function takeTurn(limiter: AttemptLimiter, key: string, nowMs: number, max?: number): boolean {
  if (limiter.isLimited(key, nowMs, max)) return false
  limiter.recordFailure(key, nowMs)
  return true
}

/** A sentence ends at . ! ? followed by a space or the end: the dots inside 1.200.000 or 12.30 do not end it. */
const SENTENCE = /[\s\S]+?[.!?]+(?=\s|$)\s*|[\s\S]+$/g

/** The text cut to at most `max` words, at the end of a sentence when it can be, never in the middle of a word. */
export function capWords(text: string, max = MAX_SPOKEN_WORDS): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  const words = clean.split(' ').filter(Boolean)
  if (words.length <= max) return clean
  let out = ''
  for (const s of clean.match(SENTENCE) ?? []) {
    const next = out === '' ? s.trim() : `${out} ${s.trim()}`
    if (next.split(' ').length > max) break
    out = next
  }
  if (out !== '') return out
  return `${words.slice(0, max).join(' ').replace(/[,;:]$/, '')}.`
}

/** The text for the voice service: at most `MAX_TTS_CHARS` characters, cut at a word. */
export function capTts(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= MAX_TTS_CHARS) return clean
  const cut = clean.slice(0, MAX_TTS_CHARS)
  const at = cut.lastIndexOf(' ')
  return (at > MAX_TTS_CHARS / 2 ? cut.slice(0, at) : cut).trim()
}

export type AudioVerdict = { ok: true } | { ok: false; status: 400 | 413; message: string }

/** Whether a recording may be sent for transcription: not empty, at most 1 MB and 20 seconds (the client says how long it ran; the size is the hard limit). */
export function checkAudio(bytes: number, seconds: number | null): AudioVerdict {
  if (!Number.isFinite(bytes) || bytes <= 0) return { ok: false, status: 400, message: 'Înregistrarea e goală.' }
  if (bytes > MAX_AUDIO_BYTES) return { ok: false, status: 413, message: 'Înregistrarea e prea mare (cel mult 4 MB).' }
  if (seconds !== null && (!Number.isFinite(seconds) || seconds > MAX_AUDIO_SECONDS)) return { ok: false, status: 413, message: `Înregistrarea e prea lungă (cel mult ${MAX_AUDIO_SECONDS} de secunde).` }
  return { ok: true }
}
