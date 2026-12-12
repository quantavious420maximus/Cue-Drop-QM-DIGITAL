import { allows, NOT_AUTHORIZED, ownsTicket } from '../domain/acces/access'
import { buyerOf } from '../domain/acces/token'
import { setConsent, setDemoOutside } from '../domain/locatie/consent'
import { addFriend, removeFriend } from '../domain/locatie/friends'
import { organizerLocation } from '../domain/locatie/organizer'
import { participantView } from '../domain/locatie/participant'
import type { Store } from '../domain/store'
import { accessOf, type TwinContext } from './live-resolvers'
import { ticketing } from '../domain/platform'

const refused = [NOT_AUTHORIZED]
const no = (errors = refused) => ({ ok: false, message: null, user_errors: errors })

/**
 * Location over GraphQL. Two separate halves that share nothing but the simulation:
 *  - the participant's own operations, which answer only for a ticket the session owns (the buyer of a client session; the password
 *    session, like everywhere else, owns every ticket). An organiser session is refused here: it has no ticket;
 *  - the organiser's one operation, `scena_locOverview`, which returns cells and totals (see `OrganizerLocation`) and takes no argument
 *    that names a person, so it has nothing to look a person up with.
 */
export function createLocatieResolvers(store: Store, now: () => Date) {
  /** The address of the buyer whose ticket this is, when the session may act for them; null otherwise. */
  const buyerFor = (ctx: TwinContext | undefined, barcode: string): string | null => {
    const access = accessOf(ctx)
    if (!access || !ownsTicket(store, access, barcode)) return null
    if (access.kind === 'owner') return ticketing(store).ticket(barcode)?.customer_email ?? null
    return buyerOf(access.claim)
  }
  return {
    Query: {
      scena_locMe: (_: unknown, a: { barcode: string }, ctx?: TwinContext) => {
        const email = buyerFor(ctx, a.barcode)
        return email ? participantView(store, email, now()) : null
      },
      scena_locOverview: (_: unknown, a: { cells?: boolean | null }, ctx?: TwinContext) => (allows(accessOf(ctx), 'organizator') ? organizerLocation(store, now(), a.cells === true) : null),
    },
    Mutation: {
      scena_locSetConsent: (_: unknown, a: { barcode: string; kind: string; on: boolean }, ctx?: TwinContext) => {
        const email = buyerFor(ctx, a.barcode)
        if (!email) return no()
        const r = setConsent(store, email, a.kind, a.on, now())
        return r.ok ? { ok: true, message: null, user_errors: [] } : no(r.errors)
      },
      scena_locAddFriend: (_: unknown, a: { barcode: string; code: string }, ctx?: TwinContext) => {
        const email = buyerFor(ctx, a.barcode)
        if (!email) return no()
        const r = addFriend(store, email, a.code, now())
        return r.ok ? { ok: true, message: r.value.message, user_errors: [] } : no(r.errors)
      },
      scena_locRemoveFriend: (_: unknown, a: { barcode: string; code: string }, ctx?: TwinContext) => {
        const email = buyerFor(ctx, a.barcode)
        if (!email) return no()
        const r = removeFriend(store, email, a.code, now())
        return r.ok ? { ok: true, message: null, user_errors: [] } : no(r.errors)
      },
      scena_locSimOutside: (_: unknown, a: { barcode: string; outside: boolean }, ctx?: TwinContext) => {
        const email = buyerFor(ctx, a.barcode)
        if (!email) return no()
        setDemoOutside(store, email, a.outside, now())
        return { ok: true, message: null, user_errors: [] }
      },
    },
  }
}
