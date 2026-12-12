import { parseState, type PitchState } from '../domain/prezentare/state'
import type { PitchMessageFacts } from '../domain/mesaj-artist/views'

/** How often the stage screen (and the open remote) asks where the pitch is: the wait for the next question is part of the delay between the press and the stage, so it is kept short. One small read each time. */
export const PITCH_POLL_MS = 700
export const PITCH_API = '/api/prezentare'

/** Where the pitch is, or null when the server did not answer with it (no session, no network). Never cached. */
export async function fetchPitch(): Promise<PitchState | null> {
  const res = await fetch(PITCH_API, { cache: 'no-store' })
  if (!res.ok) return null
  const body: unknown = await res.json()
  return body && typeof body === 'object' && typeof (body as { rev?: unknown }).rev === 'number' ? parseState(body) : null
}

/** The stage screen says which state it applied. A failure is not an error to show: the next poll says it again. */
export async function sendAck(state: Pick<PitchState, 'rev' | 'epoch'>): Promise<void> {
  try {
    await fetch(PITCH_API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ack: state.rev, epoch: state.epoch }), cache: 'no-store' })
  } catch {
    /* said again at the next poll */
  }
}

/** How often the remote asks what arrived from the artist and who bought, while one of those steps is on. */
export const PITCH_FACTS_POLL_MS = 2000
export const PITCH_FACTS_API = '/api/prezentare/fapte'

/** The facts of the artist's message for the remote, or null when the server did not answer with them. Never cached. */
export async function fetchPitchFacts(): Promise<PitchMessageFacts | null> {
  try {
    const res = await fetch(PITCH_FACTS_API, { cache: 'no-store' })
    if (!res.ok) return null
    const body = (await res.json()) as PitchMessageFacts
    return body && typeof body === 'object' && typeof body.artist === 'object' ? body : null
  } catch {
    return null
  }
}

/**
 * Asks for the real status of one clip (the same route the clip player of a page asks): a clip in work moves on only when somebody asks HeyGen about it,
 * and the remote shows what the store then says. The answer itself is not needed; a failure is asked again at the next poll.
 */
export async function nudgeClip(id: string): Promise<void> {
  try {
    await fetch(`/api/mesaj-artist/status?clip=${encodeURIComponent(id)}`, { cache: 'no-store' })
  } catch {
    /* asked again at the next poll */
  }
}
