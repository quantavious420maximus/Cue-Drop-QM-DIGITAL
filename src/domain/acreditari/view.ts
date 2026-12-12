import { linkIdOf, type RoleClaim } from '../acces/token'
import { invitationByLink } from '../oameni/invitations'
import { holderName } from '../oameni/holder'
import { allowsPerson, type PeopleScope } from '../oameni/scope'
import { oameniState } from '../oameni/state'
import type { Store } from '../store'
import { accreditationByInvitation, accreditationsOf, accreditationState } from './lookup'
import type { Accreditation, AccreditationState, BadgeKind, FrontrowOrigin } from './types'
import { zoneNameOf } from './zones'

export interface AccreditationRow {
  id: string
  person_id: string
  person: string
  type: BadgeKind
  /** Set for a demo badge a Frontrow reward made: the list then labels it as Frontrow and demo, and only the organiser may stop it. */
  frontrow: FrontrowOrigin | null
  post_id: string
  post: string
  department: string | null
  zones: { id: string; name: string }[]
  valid_from: string
  valid_until: string
  state: AccreditationState
  /** Inside now (it came in and has not gone out). Only an accreditation that stands can be inside. */
  inside: boolean
  last_gate: string | null
  /** The last four characters of the code, to tell two badges of one person apart: the whole code is never listed. */
  code_tail: string
  issued_at: string
  issued_by: string
}

/** The table of accreditations for the people the scope may see, newest first. A pure read. */
/** What the list calls the post of a Frontrow badge: it has none of Scena's. */
export const FRONTROW_POST = 'Frontrow (demo)'

export function accreditationRows(store: Store, scope: PeopleScope, now: Date): AccreditationRow[] {
  const state = oameniState(store)
  const people = new Map(state.people.map((p) => [p.id, p]))
  return accreditationsOf(state)
    // a Frontrow badge has no person of Scena: the organiser and the owner see it (named by the fan), a head of a department does not
    .map((a): { a: Accreditation; person: { name: string; department_id: string | null } | undefined } => ({ a, person: a.frontrow ? { name: a.frontrow.fan_name, department_id: null } : people.get(a.person_id) }))
    .filter((x): x is { a: Accreditation; person: { name: string; department_id: string | null } } => !!x.person && (x.a.frontrow ? scope.all : allowsPerson(store, scope, { post_id: x.a.post_id, department_id: x.person.department_id })))
    .map(({ a, person }): AccreditationRow => {
      const post = store.posts.get(a.post_id)
      const st = accreditationState(a, now)
      return {
        id: a.id,
        person_id: a.person_id,
        person: person.name,
        type: a.type,
        frontrow: a.frontrow ?? null,
        post_id: a.frontrow ? a.frontrow.request_id : a.post_id,
        post: a.frontrow ? FRONTROW_POST : (post?.title ?? a.post_id),
        department: store.departments.get(post?.department_id ?? '')?.name ?? null,
        zones: a.zones.map((id) => ({ id, name: zoneNameOf(store, id) })),
        valid_from: a.valid_from,
        valid_until: a.valid_until,
        state: st,
        inside: a.inside_since !== null && st === 'activa',
        last_gate: a.last_gate ? (store.workPoints.get(a.last_gate)?.display_name ?? a.last_gate) : null,
        code_tail: a.code.slice(-4),
        issued_at: a.issued_at,
        issued_by: a.issued_by,
      }
    })
    .sort((x, y) => y.issued_at.localeCompare(x.issued_at) || y.id.localeCompare(x.id))
}

export interface AccreditationPage {
  id: string
  name: string
  real: boolean
  post: { id: string; title: string; department: string }
  type: BadgeKind
  zones: { id: string; name: string }[]
  valid_from: string
  valid_until: string
  state: AccreditationState
  inside: boolean
  /** What the reader scans: shown as a QR code and, for a reader that types, as text. */
  code: string
}

/**
 * The accreditation of the phone in your hand: the one that came with the invitation whose link opened this session. A session that did not come
 * through an invitation link has none. A pure read; it knows only this one badge.
 */
export function accreditationPage(store: Store, claim: Pick<RoleClaim, 'role' | 'sub'>, now: Date): AccreditationPage | null {
  const linkId = linkIdOf(claim)
  const inv = linkId ? invitationByLink(store, linkId) : undefined
  const a = inv ? accreditationByInvitation(store, inv.id) : undefined
  if (!a) return null
  const post = store.posts.get(a.post_id)
  if (!post) return null
  const who = oameniState(store).people.find((p) => p.id === a.person_id)
  const holder = who ? { name: who.name, real: true } : holderName(store, post.id)
  return {
    id: a.id,
    name: holder.name,
    real: holder.real,
    post: { id: post.id, title: post.title, department: store.departments.get(post.department_id ?? '')?.name ?? store.directions.get(post.direction_id)?.name ?? '' },
    type: a.type,
    zones: a.zones.map((id) => ({ id, name: zoneNameOf(store, id) })),
    valid_from: a.valid_from,
    valid_until: a.valid_until,
    state: accreditationState(a, now),
    inside: a.inside_since !== null,
    code: a.code,
  }
}
