import { addPerson } from '../../src/domain/oameni/import'
import { inviteToPost } from '../../src/domain/oameni/invitations'
import { oameniState } from '../../src/domain/oameni/state'
import { NOW, ORGANIZER, OWNER, postAccess, roleAccess, world, type World } from '../oameni/helpers'

export { NOW, ORGANIZER, OWNER, postAccess, roleAccess, world }
export type { World }
export const HOUR = 3_600_000
export const later = (h: number): Date => new Date(NOW.getTime() + h * HOUR)

/** The first gate of the store: the place a reader stands at. */
export const gateOf = (w: World): string => [...w.store.workPoints.values()].find((p) => p.kind === 'poarta')!.id

/** A person on a post, invited: the accreditation comes with the invitation. */
export function staffed(w: World, name = 'Ana', post = w.own[0].id, type?: 'staff' | 'artist' | 'partener' | 'presa', now: Date = NOW) {
  const r = addPerson(w.store, w.all, { name, email: `${name.toLowerCase().replace(/\W/g, '')}@x.ro`, post }, now)
  if (!r.ok) throw new Error(r.errors[0].code)
  const inv = inviteToPost(w.store, w.all, r.value.id, 24, now, type ? { type } : undefined)
  if (!inv.ok) throw new Error(inv.errors[0].code)
  const state = oameniState(w.store)
  const accreditation = state.accreditations?.find((a) => a.invitation_id === inv.value.invitation.id)
  if (!accreditation) throw new Error('acreditare')
  return { person: r.value, invitation: inv.value.invitation, accreditation }
}

/** The barcodes of the demo tickets of the store. */
export const barcodes = (w: World): string[] => [...w.store.tickets.values()].map((t) => t.barcode)
