/** The small pure parts of the voice recorder, apart from the browser so they are tested without one. */

export type RecorderPhase = 'idle' | 'recording' | 'recorded' | 'sending'

/** What the recorder is asked for, in the order of preference. The server takes `audio/webm`, `audio/mp4` and `audio/ogg`, whatever their parameters. */
export const VOICE_RECORDER_MIMES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/ogg'] as const

/** The first kind this browser can record, '' to let the browser choose (it supports none of the list by name), null when it cannot be asked at all. */
export function pickVoiceMime(supported: ((mime: string) => boolean) | null): string | null {
  if (!supported) return null
  try {
    return VOICE_RECORDER_MIMES.find((m) => supported(m)) ?? ''
  } catch {
    return ''
  }
}

/** How loud a block of samples is, 0 to 1: the largest swing away from silence (128 in an unsigned byte), a little amplified so speech fills the bar. */
export function levelOf(samples: Uint8Array): number {
  let peak = 0
  for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i] - 128))
  return Math.min(1, (peak / 128) * 1.6)
}

/** The address of the voice sample of an artist: where it is sent (with its length) and where it is listened to from. */
export const voiceApi = (slug: string, seconds?: number): string => `/api/mesaj-artist/voce?act=${encodeURIComponent(slug)}${seconds === undefined ? '' : `&secunde=${Math.max(1, Math.round(seconds))}`}`
