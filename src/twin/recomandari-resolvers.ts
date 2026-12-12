import { toRon } from '../domain/money'
import { acceptOffer, declineOffer } from '../domain/recomandari/decide'
import { offersForAsync, offersForVia, type AsyncOfferWriter } from '../domain/recomandari/offers'
import type { ResolverOptions } from './options'
import { getPriorities, setPriorities } from '../domain/recomandari/priorities'
import { offerStats } from '../domain/recomandari/stats'
import type { Offer, Priority } from '../domain/recomandari/types'
import { pickOfferWriter } from '../domain/recomandari/writer'
import type { Store } from '../domain/store'
import type { Result } from '../domain/types'

const errorsOf = (r: Result<unknown>) => (r.ok ? [] : r.errors)

export function mapOffer(o: Offer) {
  return {
    ...o,
    unit_price: o.unit_price === null ? null : toRon(o.unit_price),
    group_price: o.unit_price === null ? null : toRon(o.unit_price * o.quantity),
  }
}

/** Start of the day of `now`, UTC. */
const startOfDay = (now: Date) => new Date(`${now.toISOString().slice(0, 10)}T00:00:00.000Z`)

/**
 * Thin resolvers for Recomandări. They never throw for bad input: unknown ids come back as user_errors or an empty list.
 * `writer`: undefined picks Claude when ANTHROPIC_API_KEY is set; null never uses one.
 */
export function createRecomandariResolvers(store: Store, now: () => Date, writer?: AsyncOfferWriter | null, options: ResolverOptions = {}) {
  const w = writer === undefined ? pickOfferWriter() : (writer ?? undefined)
  return {
    Query: {
      scena_offers: async (_: unknown, a: { fanId: string }) => (await (options.run ? offersForVia(options.run, a.fanId, now(), { writer: w }) : offersForAsync(store, a.fanId, now(), { writer: w }))).map(mapOffer),
      scena_priorities: () => getPriorities(store),
      scena_offerStats: (_: unknown, a: { since?: string | null }) => {
        const parsed = a.since ? new Date(a.since) : null
        return offerStats(store, parsed && !Number.isNaN(parsed.getTime()) ? parsed : startOfDay(now()))
      },
    },
    Mutation: {
      scena_acceptOffer: (_: unknown, a: { id: string }) => {
        const r = acceptOffer(store, a.id, now())
        return r.ok ? { offer: mapOffer(r.value.offer), cart_id: r.value.cart_id, user_errors: [] } : { offer: null, cart_id: null, user_errors: r.errors }
      },
      scena_declineOffer: (_: unknown, a: { id: string }) => {
        const r = declineOffer(store, a.id, now())
        return r.ok ? { offer: mapOffer(r.value), user_errors: [] } : { offer: null, user_errors: r.errors }
      },
      scena_setPriorities: (_: unknown, a: { priorities: { gap: string; weight: number; note: string; active: boolean }[] }) => {
        const r = setPriorities(store, a.priorities as Priority[], now())
        return { priorities: r.ok ? r.value : getPriorities(store), user_errors: errorsOf(r) }
      },
    },
  }
}
