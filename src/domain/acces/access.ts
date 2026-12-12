import { isRole, type Role } from './roles'
import { buyerOf, postIdOf, type RoleClaim } from './token'
import type { Store } from '../store'
import { claimLive } from '../teren/links'
import { moneyScope } from '../bani/access'
import { scopeForAccess } from '../control/scope'
import { peopleScope } from '../oameni/scope'
import { mayOpenDepartment } from '../departament/access'
import { SOCIAL_DEPARTMENT_CODE } from '../studio/code'
import { ticketing } from '../platform'

/** Who is asking. The owner (the password, or no gate in development) may do anything; a role only what its job is. */
export type Access = { kind: 'owner' } | { kind: 'role'; claim: RoleClaim }

export const OWNER: Access = { kind: 'owner' }

export const NOT_AUTHORIZED = { code: 'NEAUTORIZAT', message: 'Rolul tău nu are voie să facă asta.' }

export const roleOf = (access: Access): Role | null => (access.kind === 'role' ? access.claim.role : null)

/** True for the owner and for any of the listed roles. */
export const allows = (access: Access | null | undefined, ...roles: Role[]): boolean => !!access && (access.kind === 'owner' || roles.includes(access.claim.role))

/** A ticket belongs to the buyer a client session was made for. The owner owns every ticket. */
export function ownsTicket(store: Store, access: Access | null | undefined, barcode: string): boolean {
  if (!access) return false
  if (access.kind === 'owner') return true
  if (access.claim.role !== 'client') return false
  const email = buyerOf(access.claim)
  const ticket = ticketing(store).ticket(barcode)
  return !!email && !!ticket && ticket.customer_email.trim().toLowerCase() === email
}

export type LiveVerdict = { ok: true; role: Role; subject: string | undefined } | { ok: false; message: string }

/**
 * The role and subject a live poll may use. The session decides: the arguments are only hints that must match it.
 * The owner may ask for any role.
 */
export function authorizeLive(store: Store, access: Access | null | undefined, role: string, subject: string | undefined): LiveVerdict {
  if (!access) return { ok: false, message: 'Nu ești autentificat.' }
  if (!isRole(role)) return { ok: false, message: 'Rol necunoscut.' }
  if (access.kind === 'owner') return { ok: true, role, subject }
  const mine = access.claim
  if (mine.role !== role) return { ok: false, message: 'Rolul tău nu poate citi evenimentele altui rol.' }
  switch (mine.role) {
    case 'artist':
      return subject === mine.sub ? { ok: true, role, subject } : { ok: false, message: 'Artistul poate citi doar evenimentele actului lui.' }
    case 'client':
      if (subject === undefined || subject === '') return { ok: true, role, subject: undefined }
      return ownsTicket(store, access, subject) ? { ok: true, role, subject } : { ok: false, message: 'Biletul acesta nu e al tău.' }
    default:
      return { ok: true, role, subject: undefined }
  }
}

/** The pages that show one person's or one role's data. Everything else a role may open is public inside the demo. */
export type PageScope =
  | { page: 'artist'; act: string }
  | { page: 'ticket'; barcode: string }
  | { page: 'order'; order: string }
  | { page: 'participant'; fanId: string }
  | { page: 'team' }
  | { page: 'regie' }
  | { page: 'wall' }
  | { page: 'stare' }
  | { page: 'prezentare' }
  | { page: 'qr' }
  | { page: 'incident'; id: string }
  | { page: 'harta' }
  | { page: 'control' }
  | { page: 'eu' }
  | { page: 'bani' }
  | { page: 'oameni' }
  | { page: 'poarta' }
  | { page: 'departament'; id: string }
  | { page: 'bucla' }
  | { page: 'frontrow' }
  | { page: 'mesaj' }
  | { page: 'studio-echipa' }
  | { page: 'studio-setari' }

/**
 * The one rule for „may this session open this page”, used by every page and shared with the actions' checks.
 * The owner opens everything. The organiser opens every page of the console side and every ticket, order and participant.
 * The director's wall is the owner's only, since it opens pages that no single role may open together.
 * An artist opens only its own act's page, a client only what belongs to the buyer of its session, the team only `/echipa`.
 */
export function canView(store: Store, access: Access | null | undefined, scope: PageScope, now: Date): boolean {
  if (!access) return false
  if (access.kind === 'owner') return true
  const { role, sub } = access.claim
  // a session that came in through a link of `/qr` stops the moment the link is revoked or past its end
  if (!claimLive(store, access.claim, now)) return false
  switch (scope.page) {
    case 'artist':
      return role === 'organizator' || (role === 'artist' && sub === scope.act)
    case 'ticket':
      return role === 'organizator' || ownsTicket(store, access, scope.barcode)
    case 'order': {
      if (role === 'organizator') return true
      const email = buyerOf(access.claim)
      const order = ticketing(store).order(scope.order)
      return role === 'client' && !!email && !!order && order.email.trim().toLowerCase() === email
    }
    case 'participant': {
      if (role === 'organizator') return true
      const email = buyerOf(access.claim)
      const fan = store.fans.get(scope.fanId)
      return role === 'client' && !!email && !!fan && fan.email.trim().toLowerCase() === email
    }
    case 'team':
      return role === 'echipa' || role === 'organizator'
    case 'studio-echipa':
      return role === 'marketing' || role === 'organizator'
    case 'studio-setari':
      return role === 'organizator'
    case 'regie':
    case 'qr':
    case 'incident':
    case 'harta':
      return role === 'organizator'
    case 'control':
      // the control room: the organiser sees all of it, a session bound to a post sees the part that post is in charge of
      if (role === 'organizator') return true
      return role === 'post' && store.posts.has(postIdOf(access.claim) ?? '')
    case 'eu':
      // the phone page of a post: only a session bound to a post, and only its own
      return role === 'post' && store.posts.has(postIdOf(access.claim) ?? '')
    case 'bani':
      // the money pages: the organiser, and the head of a finance department (or a director over one); a field post, a team lead or any other head gets nothing
      if (role === 'organizator') return true
      return role === 'post' && moneyScope(scopeForAccess(store, access, now))
    case 'oameni':
      // the people page: the organiser, a department head and a director of a direction (each sees its own part); a team lead, a field post and every other role get nothing
      return role === 'organizator' || (role === 'post' && peopleScope(store, access, now) !== null)
    case 'poarta':
      // the gate reader: the organiser, and a post that stands at a gate (the people who scan); no other post, no other role
      if (role === 'organizator') return true
      return role === 'post' && store.workPoints.get(store.posts.get(postIdOf(access.claim) ?? '')?.work_point_id ?? '')?.kind === 'poarta'
    case 'departament':
      // the home of a department: the organiser opens every one; a session bound to a post opens its own department's (a head, a team lead and a plain post alike) and, for a director, those of the direction
      if (role === 'organizator') return true
      return role === 'post' && mayOpenDepartment(store, scopeForAccess(store, access, now), scope.id)
    case 'bucla': {
      // the Loop page (clips that brought orders, the ranking of fans, the perk): the organiser, and a session bound to a post of the department „Social și creatori”
      if (role === 'organizator') return true
      const post = role === 'post' ? store.posts.get(postIdOf(access.claim) ?? '') : undefined
      return !!post && store.departments.get(post.department_id ?? '')?.code === SOCIAL_DEPARTMENT_CODE
    }
    case 'frontrow':
      // the organiser's Frontrow console (approval queue, missions, results): the organiser and the owner; no other role. (An artist reads its own act's missions through `artist`, a fan through the member pages.)
      return role === 'organizator'
    case 'mesaj':
      // the approval of the artist's message (consent, sample, text, the buyers' clips and the day's use): the organiser and the owner; never the artist
      return role === 'organizator'
    case 'stare':
      // the status page and the switches: the owner's (the password session) alone, as the organiser's code is shown on a projector
      return false
    case 'prezentare':
      // the pitch remote, the stage screen's page and the slides: the owner's alone (whoever holds the remote moves the screen the whole room looks at)
      return false
    case 'wall':
      // the wall frames the pages of every role, which an organiser session may not open: it is the password session's alone
      return false
  }
}
