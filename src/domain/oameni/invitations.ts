import { append } from '../journal'
import type { Store } from '../store'
import { HOUR, terenState } from '../teren/state'
import { issueLink, linkRoom, LINK_ROOM as ROOM, revokeLink } from '../teren/links'
import type { EntryLink } from '../teren/types'
import { personById, reachable, refuse } from './people'
import { makeAccreditation, revokeAccreditations } from '../acreditari/issue'
import { accreditationsOf } from '../acreditari/lookup'
import type { AccreditationType } from '../acreditari/types'
import { allowsPost, type PeopleScope } from './scope'
import { nextOameniId, oameniState, patchOameni } from './state'
import { MAX_ACCREDITATIONS } from '../acreditari/types'
import { MAX_INVITATIONS, MAX_INVITE_HOURS, type Invitation, type InvitationState, type Person, type Result } from './types'

/** Where an invitation stands now: sent, taken up (somebody came in through it), run out, or stopped. Stopped wins over everything; taken up over run out. */
export function invitationState(inv: Pick<Invitation, 'accepted_at' | 'revoked_at' | 'expires_at'>, now: Date): InvitationState {
  if (inv.revoked_at !== null) return 'revocata'
  if (inv.accepted_at !== null) return 'acceptata'
  return Date.parse(inv.expires_at) > now.getTime() ? 'trimisa' : 'expirata'
}

/** An invitation that still opens the door: not stopped, not run out (for the phone link behind it). */
export const invitationOpen = (inv: Invitation, now: Date): boolean => inv.revoked_at === null && Date.parse(inv.expires_at) > now.getTime()

/** Most live phone links the list of the demo event keeps (a prepared event keeps more: see `linkRoom`). An invitation made past it would silently lose an older one, so it is refused. */
export const LINK_ROOM = ROOM

/**
 * An invitation for a person: a signed link to their post, made through the same phone links as `/qr` (expiry, revocation, the session of the post).
 * Nothing is sent anywhere; the organiser copies the link or shows its QR code. One standing invitation per person: stop it first to make another.
 */
export function inviteToPost(store: Store, scope: PeopleScope, personId: string, hours: number, now: Date, opts: { type?: AccreditationType } = {}): Result<{ invitation: Invitation; link: EntryLink }> {
  const state = oameniState(store)
  const person = reachable(store, scope, personId)
  if (!person) return refuse('PERSON_NOT_FOUND')
  if (person.revoked_at !== null) return refuse('PERSON_REVOKED')
  if (person.post_id === null) return refuse('NO_POST')
  if (!allowsPost(store, scope, person.post_id)) return refuse('POST_OUT_OF_SCOPE')
  if (!Number.isFinite(hours) || hours < 1 || hours > MAX_INVITE_HOURS) return refuse('BAD_EXPIRY')
  const standing = state.invitations.find((i) => i.person_id === person.id && i.revoked_at === null && invitationOpen(i, now))
  if (standing) return refuse(standing.accepted_at !== null ? 'ALREADY_ACTIVE' : 'ALREADY_INVITED')
  if (state.invitations.length >= MAX_INVITATIONS) return refuse('LIMIT_INVITATIONS')
  if (accreditationsOf(state).length >= MAX_ACCREDITATIONS) return refuse('LIMIT_INVITATIONS')
  const live = terenState(store).links.filter((l) => Date.parse(l.expires_at) > now.getTime()).length
  if (live >= linkRoom(store)) return refuse('TOO_MANY_LINKS')
  const made = issueLink(store, person.post_id, scope.by, new Date(now.getTime() + hours * HOUR), now)
  if (!made.ok) return made
  const invitation: Invitation = {
    id: nextOameniId(store, 'inv'),
    person_id: person.id,
    post_id: person.post_id,
    link_id: made.value.link.id,
    issued_by: scope.by,
    issued_at: now.toISOString(),
    expires_at: made.value.link.expires_at,
    accepted_at: null,
    revoked_at: null,
    revoked_by: null,
    revoke_reason: null,
  }
  const accreditation = makeAccreditation(store, state, { person_id: person.id, post_id: invitation.post_id, invitation_id: invitation.id, type: opts.type ?? 'staff', by: scope.by }, now)
  patchOameni(store, { invitations: [...state.invitations, invitation], ...(accreditation ? { accreditations: [...accreditationsOf(state), accreditation] } : {}) })
  append(store, { type: 'oameni.invitation_issued', actor: null, subject: `person:${person.id}`, data: { person_id: person.id, invitation_id: invitation.id, post_id: invitation.post_id, link_id: invitation.link_id, by: scope.by }, synthetic: true }, now)
  return { ok: true, value: { invitation, link: made.value.link } }
}

/** Stops an invitation: the phone link stops with it, so a session that came in through it is refused from then on. The person stays on the list and on the post. */
export function revokeInvitation(store: Store, scope: PeopleScope, invitationId: string, now: Date): Result<Invitation> {
  const state = oameniState(store)
  const inv = state.invitations.find((i) => i.id === invitationId)
  const person = inv ? reachable(store, scope, inv.person_id) : undefined
  if (!inv || !person) return refuse('INVITATION_NOT_FOUND')
  if (inv.revoked_at !== null) return refuse('INVITATION_REVOKED')
  const next: Invitation = { ...inv, revoked_at: now.toISOString(), revoked_by: scope.by, revoke_reason: 'manual' }
  revokeLink(store, inv.link_id, scope.by, now)
  const accreditations = revokeAccreditations(store, state, (a) => a.invitation_id === inv.id, scope.by, 'invitation', now)
  patchOameni(store, { invitations: state.invitations.map((i) => (i.id === inv.id ? next : i)), accreditations })
  append(store, { type: 'oameni.invitation_revoked', actor: null, subject: `person:${person.id}`, data: { person_id: person.id, invitation_id: inv.id, link_id: inv.link_id, by: scope.by }, synthetic: true }, now)
  return { ok: true, value: next }
}

/** The invitation made through this phone link, if any (the entry route asks before it writes anything). */
export const invitationByLink = (store: Store, linkId: string): Invitation | undefined => oameniState(store).invitations.find((i) => i.link_id === linkId)

/**
 * The first time somebody comes in through the link of an invitation: it becomes „acceptata” and the person „activ”. Later visits change nothing.
 * Only an invitation that is not stopped and has not run out is taken up. Returns the person when this call is the one that took it up.
 */
export function acceptInvitation(store: Store, linkId: string, now: Date): Person | null {
  const state = oameniState(store)
  const inv = state.invitations.find((i) => i.link_id === linkId)
  if (!inv || inv.accepted_at !== null || !invitationOpen(inv, now)) return null
  const person = personById(state, inv.person_id)
  if (!person || person.revoked_at !== null || person.post_id !== inv.post_id) return null
  patchOameni(store, { invitations: state.invitations.map((i) => (i.id === inv.id ? { ...i, accepted_at: now.toISOString() } : i)) })
  append(store, { type: 'oameni.invitation_accepted', actor: null, subject: `person:${person.id}`, data: { person_id: person.id, invitation_id: inv.id, link_id: inv.link_id }, synthetic: true }, now)
  return person
}

/** Who made an invitation, in words the screen can put in its own language. */
export type Issuer = { kind: 'proprietar' } | { kind: 'organizator' } | { kind: 'post'; title: string; holder: string } | { kind: 'necunoscut' }

export function issuerOf(store: Store, by: string): Issuer {
  if (by === 'proprietar') return { kind: 'proprietar' }
  if (by === 'organizator') return { kind: 'organizator' }
  const post = by.startsWith('post:') ? store.posts.get(by.slice(5)) : undefined
  return post ? { kind: 'post', title: post.title, holder: post.holder } : { kind: 'necunoscut' }
}

export interface InvitationRow {
  id: string
  person_id: string
  person: string
  post_id: string
  post: string
  link_id: string
  issuer: Issuer
  issued_at: string
  expires_at: string
  accepted_at: string | null
  revoked_at: string | null
  state: InvitationState
  /** Whether the link can still be copied or shown: not stopped and not run out. */
  open: boolean
}

/** Who invited whom, newest first, for the people the scope may see. */
export function invitationRows(store: Store, scope: PeopleScope, now: Date): InvitationRow[] {
  const state = oameniState(store)
  return state.invitations
    .map((i) => ({ i, person: reachable(store, scope, i.person_id) }))
    .filter((x): x is { i: Invitation; person: Person } => !!x.person)
    .map(({ i, person }): InvitationRow => ({
      id: i.id,
      person_id: person.id,
      person: person.name,
      post_id: i.post_id,
      post: store.posts.get(i.post_id)?.title ?? i.post_id,
      link_id: i.link_id,
      issuer: issuerOf(store, i.issued_by),
      issued_at: i.issued_at,
      expires_at: i.expires_at,
      accepted_at: i.accepted_at,
      revoked_at: i.revoked_at,
      state: invitationState(i, now),
      open: invitationOpen(i, now),
    }))
    .sort((a, b) => b.issued_at.localeCompare(a.issued_at) || b.id.localeCompare(a.id))
}
