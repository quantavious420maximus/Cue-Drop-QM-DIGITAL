import type { Access } from '../acces/access'
import { buyerOf, clientSub, type RoleClaim } from '../acces/token'
import { fail, ok, type Result } from './result'
import type { Actor, Artist } from './state'

/**
 * How the three areas of Frontrow sit beside Scena's roles (see `domain/acces`):
 * - a fan is a `client` session whose subject names a Frontrow fan instead of a buyer's e-mail (`frontrow:f-3`, in the same base64url form);
 *   such a subject is never an e-mail, so it can never be the owner of a ticket, an order or a participant;
 * - an artist is Scena's own `artist` session: its subject is the act, and the act is the `slug` of the Frontrow artist;
 * - the organiser is Scena's `organizator` role, and the owner (the password) acts as the organiser.
 */
export const FAN_SUBJECT = 'frontrow:'

/** The subject of the client session of one fan. */
export const fanSub = (fanId: string): string => clientSub(`${FAN_SUBJECT}${fanId}`)

/** The fan a role session belongs to; null for any other session, including a client who holds a ticket. */
export function fanIdOf(claim: Pick<RoleClaim, 'role' | 'sub'> | null | undefined): string | null {
  const who = claim ? buyerOf(claim) : null
  if (!who || !who.startsWith(FAN_SUBJECT)) return null
  const id = who.slice(FAN_SUBJECT.length)
  return /^f-\d{1,9}$/.test(id) ? id : null
}

/** A member, from the role session that is in the cookie (the password session, if any, is not looked at: the owner is not a fan). */
export const memberActor = (claim: Pick<RoleClaim, 'role' | 'sub'> | null | undefined): Actor | null => {
  const fanId = fanIdOf(claim)
  return fanId ? { role: 'membru', fanId } : null
}

/** The organiser: the owner, or a session of the role `organizator`. */
export function organiserActor(access: Access | null | undefined): Actor | null {
  if (!access) return null
  return access.kind === 'owner' || access.claim.role === 'organizator' ? { role: 'organizator' } : null
}

/**
 * Who is looking at the area of one act. The artist of that act (a session whose subject is the act's slug) is an artist; the organiser
 * and the owner are the organiser; anybody else, and an artist of another act, is nobody.
 */
export function actorForAct(access: Access | null | undefined, artist: Artist | undefined): Actor | null {
  if (!access) return null
  if (access.kind === 'owner' || access.claim.role === 'organizator') return { role: 'organizator' }
  if (artist && access.claim.role === 'artist' && access.claim.sub === artist.slug) return { role: 'artist', artistId: artist.id }
  return null
}

/** The only artist session may propose: it must hold the act. Returns the actor or a refusal. */
export function proposerOf(access: Access | null | undefined, artist: Artist | undefined): Result<Actor> {
  const actor = actorForAct(access, artist)
  return actor?.role === 'artist' ? ok(actor) : fail('not_allowed', 'Your role may not do this.')
}
