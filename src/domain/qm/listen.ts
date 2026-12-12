/**
 * Listening: how long and when it stops. The old limits were 20 seconds in all (stopped at 19.5), recognition that ended at the first
 * pause of the browser, and a 1 MB recording. Now a long instruction with natural pauses fits: up to 60 seconds, stop after about two
 * seconds of real silence once speech has started, or when the person taps stop.
 */
export const LISTEN = {
  /** The longest one recording. */
  max_seconds: 60,
  /** Silence after speech that ends it. */
  silence_ms: 2000,
  /** Nothing said at all for this long: give up. */
  no_speech_ms: 8000,
  /** A level (0 to 1) above this counts as speech. */
  speech_level: 0.04,
  /** Bitrate asked of the recorder: 24 kbit/s of Opus is 180 KB for the 60 seconds. */
  bits_per_second: 24_000,
  /// A press shorter than this is a tap (toggle), a longer one is push-to-talk.
  tap_ms: 350,
} as const

export interface ListenState {
  phase: 'idle' | 'listening' | 'done'
  /** ms since the start, of the last speech heard; null until there was any. */
  last_speech: number | null
  /** ms since the start. */
  elapsed: number
  /** Why it stopped. */
  reason: 'max' | 'silence' | 'no_speech' | 'tap' | 'release' | null
  /** The press that started it was a hold (push-to-talk): letting go stops it. */
  hold: boolean
}

export type ListenEvent =
  | { type: 'start' }
  | { type: 'tick'; at: number; level: number }
  | { type: 'press_up'; held_ms: number }
  | { type: 'tap_stop' }

export const IDLE: ListenState = { phase: 'idle', last_speech: null, elapsed: 0, reason: null, hold: false }

/** The state machine of one listening. Pure: time and level come in, a state comes out. */
export function nextListen(s: ListenState, e: ListenEvent): ListenState {
  switch (e.type) {
    case 'start':
      // a second press while listening is a tap on stop
      return s.phase === 'listening' ? { ...s, phase: 'done', reason: 'tap' } : { ...IDLE, phase: 'listening', hold: true }
    case 'press_up':
      if (s.phase !== 'listening') return s
      // a long press was push-to-talk: letting go ends it; a tap leaves it listening until silence or the next tap
      return e.held_ms >= LISTEN.tap_ms ? { ...s, phase: 'done', reason: 'release' } : { ...s, hold: false }
    case 'tap_stop':
      return s.phase === 'listening' ? { ...s, phase: 'done', reason: 'tap' } : s
    case 'tick': {
      if (s.phase !== 'listening') return s
      const last = e.level >= LISTEN.speech_level ? e.at : s.last_speech
      const next = { ...s, elapsed: e.at, last_speech: last }
      if (e.at >= LISTEN.max_seconds * 1000) return { ...next, phase: 'done', reason: 'max' }
      if (last !== null && e.at - last >= LISTEN.silence_ms && !s.hold) return { ...next, phase: 'done', reason: 'silence' }
      if (last === null && e.at >= LISTEN.no_speech_ms && !s.hold) return { ...next, phase: 'done', reason: 'no_speech' }
      return next
    }
  }
}
