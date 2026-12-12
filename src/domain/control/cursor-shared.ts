/** What the time cursor shares with the browser: no store, no programme, nothing a client bundle should not carry. */

export const SPEEDS = [1, 10, 60] as const
export type Speed = (typeof SPEEDS)[number]
export const DEFAULT_SPEED: Speed = 10

/** How near to „acum” the cursor counts as „acum”: the poll's own beat, so a cursor dragged next to „acum” does not leave the present. */
export const NOW_SNAP_MS = 20_000

const MIN = 60_000

/**
 * What the address asks for: an ISO instant (`2026-07-09T20:30:00.000Z`), or minutes from now with a sign (`-90`, `+30`). Anything else, or
 * nothing, is „acum” (null).
 */
export function parseCursor(raw: string | null | undefined, now: Date): Date | null {
  if (!raw) return null
  const text = raw.trim()
  if (/^[+-]\d{1,4}$/.test(text)) return new Date(now.getTime() + Number(text) * MIN)
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(text)) return null
  const ms = Date.parse(text)
  return Number.isFinite(ms) ? new Date(ms) : null
}

export const isSpeed = (n: number): n is Speed => (SPEEDS as readonly number[]).includes(n)

/** The refusal every action gives while the cursor is off „acum”. */
export const PAST_REFUSAL = 'Acțiunile se fac doar în prezent'

/** The same refusal for a session that may move the clock in the simulation: it points to the button that makes the moment the present. */
export const ANCHOR_HINT = 'Deschide ceasul și alege „Continuă simularea” pentru a putea acționa.'
